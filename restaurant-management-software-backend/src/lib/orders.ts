import type { Queryable } from '../db/index.js'
import { badRequest, conflict, notFound } from './errors.js'
import { computeTotals, couponDiscount } from './money.js'
import { emit } from './events.js'

export type OrderRow = Record<string, any>

export async function orgSettings(q: Queryable, org: string) {
  const o = await q.one<any>('select settings, timezone from orgs where id = $1', [org])
  return { service_rate: 5, packing_per_item_paise: 1000, ...(o?.settings ?? {}), timezone: o?.timezone ?? 'Asia/Kolkata' }
}

export async function validateCoupon(q: Queryable, org: string, code: string, ctx: { subtotal: number; customer_id?: string | null; channel: string; type?: string }) {
  const c = await q.one<any>('select * from coupons where org_id = $1 and upper(code) = upper($2) and is_active', [org, code])
  if (!c) throw badRequest('That coupon code is not valid')
  const now = Date.now()
  if (c.valid_from && new Date(c.valid_from).getTime() > now) throw badRequest('This coupon is not active yet')
  if (c.valid_to && new Date(c.valid_to).getTime() < now) throw badRequest('This coupon has expired')
  if (c.usage_limit != null && c.used_count >= c.usage_limit) throw badRequest('This coupon has been fully used')
  if (ctx.subtotal < c.min_order_paise) throw badRequest(`Add ₹${Math.ceil((c.min_order_paise - ctx.subtotal) / 100)} more to use this coupon`)
  if (c.channels?.length && !c.channels.includes(ctx.channel)) throw badRequest('This coupon is not valid on this channel')
  if (ctx.customer_id) {
    if (c.first_time_only && (await q.one('select 1 from orders where customer_id = $1 and status = $2 limit 1', [ctx.customer_id, 'completed']))) throw badRequest('This offer is only for first orders')
    if (c.per_customer_limit != null) {
      const n = await q.one<any>('select count(*)::int as n from orders where customer_id = $1 and upper(coupon_code) = upper($2) and status <> $3', [ctx.customer_id, code, 'cancelled'])
      if (n.n >= c.per_customer_limit) throw badRequest('You have already used this coupon the maximum number of times')
    }
  } else if (c.first_time_only || c.per_customer_limit != null) throw badRequest('Add a customer to use this coupon')
  return c
}

/** Recompute every money field on the order from its live lines. Always call after changing items. */
export async function recalc(q: Queryable, orderId: string) {
  const o = await q.one<any>('select * from orders where id = $1', [orderId])
  if (!o) throw notFound('Order')
  const lines = await q.query<any>(
    `select price_paise, qty, tax_rate::float as tax_rate, voided,
            coalesce((select sum((m->>'price_paise')::int) from jsonb_array_elements(modifiers) m), 0)::int as modifiers_paise
       from order_items where order_id = $1`, [orderId])
  const st = await orgSettings(q, o.org_id)
  const raw = lines.filter((l: any) => !l.voided).reduce((a: number, l: any) => a + (l.price_paise + l.modifiers_paise) * l.qty, 0)
  let discount = 0; const meta = { ...(o.meta ?? {}) }; delete meta.free_delivery
  if (o.coupon_code) {
    const c = await q.one<any>('select * from coupons where org_id = $1 and upper(code) = upper($2)', [o.org_id, o.coupon_code])
    if (c) { const r = couponDiscount(c, raw); discount += r.discount; if (r.freeDelivery) meta.free_delivery = true }
  }
  if (meta.discount_percent) discount += Math.round((raw * Number(meta.discount_percent)) / 100)
  const t = computeTotals(lines, {
    type: o.type, discount_paise: discount, service_rate: st.service_rate, waive_service: !!meta.waive_service,
    packing_per_item_paise: st.packing_per_item_paise, delivery_fee_paise: meta.free_delivery ? 0 : (meta.delivery_fee_paise ?? 0),
  })
  await q.query(
    `update orders set subtotal_paise=$2, discount_paise=$3, service_paise=$4, packing_paise=$5, delivery_fee_paise=$6, tax_paise=$7, round_off_paise=$8, total_paise=$9, meta=$10, updated_at=now() where id=$1`,
    [orderId, t.subtotal, t.discount, t.service, t.packing, t.delivery_fee, t.tax, t.round_off, t.total, JSON.stringify(meta)])
  return t
}

export async function loadOrder(q: Queryable, orderId: string, org: string) {
  const o = await q.one<any>(
    `select o.*, t.name as table_name, c.name as customer_name, c.phone as customer_phone, ou.name as outlet_name
       from orders o left join dining_tables t on t.id = o.table_id left join customers c on c.id = o.customer_id join outlets ou on ou.id = o.outlet_id
      where o.id = $1 and o.org_id = $2`, [orderId, org])
  if (!o) throw notFound('Order')
  const [items, kots, payments] = await Promise.all([
    q.query('select * from order_items where order_id = $1 order by created_at, id', [orderId]),
    q.query('select * from kots where order_id = $1 order by number', [orderId]),
    q.query('select * from payments where order_id = $1 order by created_at', [orderId]),
  ])
  return { ...o, items, kots, payments, balance_paise: Math.max(0, o.total_paise - o.paid_paise) }
}

/** Send every not-yet-sent line to the kitchen, one KOT per station. */
export async function fireKot(q: Queryable, org: string, orderId: string) {
  const o = await q.one<any>('select * from orders where id = $1 and org_id = $2', [orderId, org])
  if (!o) throw notFound('Order')
  if (['completed', 'cancelled'].includes(o.status)) throw conflict('This order is already closed')
  const pending = await q.query<any>('select * from order_items where order_id = $1 and kot_id is null and not voided', [orderId])
  if (!pending.length) return []
  const byStation = new Map<string, any[]>()
  for (const it of pending) byStation.set(it.station, [...(byStation.get(it.station) ?? []), it])
  const base = (await q.one<any>('select coalesce(max(number),0)::int as n from kots where outlet_id = $1 and created_at >= current_date', [o.outlet_id]))!.n
  const made: any[] = []; let n = base
  for (const [station, its] of byStation) {
    const k = await q.one<any>('insert into kots (org_id, outlet_id, order_id, number, station) values ($1,$2,$3,$4,$5) returning *', [org, o.outlet_id, orderId, ++n, station])
    await q.query('update order_items set kot_id = $1 where id = any($2::uuid[])', [k.id, its.map((i) => i.id)])
    made.push({ ...k, items: its.map((i) => ({ name: i.name, qty: i.qty, note: i.note })) })
  }
  if (['open', 'accepted', 'placed'].includes(o.status)) await q.query("update orders set status = 'preparing', updated_at = now() where id = $1", [orderId])
  for (const k of made) emit(org, 'kot.created', { order_id: orderId, order_number: o.number, kot: k }, o.outlet_id)
  return made
}

export async function walletTx(q: Queryable, org: string, customerId: string, amount: number, kind: string, note?: string, ref?: string, by?: string) {
  const c = await q.one<any>('update customers set wallet_paise = wallet_paise + $3 where id = $1 and org_id = $2 and wallet_paise + $3 >= 0 returning wallet_paise', [customerId, org, amount])
  if (!c) { if (!(await q.one('select 1 from customers where id = $1 and org_id = $2', [customerId, org]))) throw notFound('Customer'); throw badRequest('Not enough wallet balance') }
  return q.one<any>('insert into wallet_tx (org_id, customer_id, amount_paise, kind, note, ref, balance_after_paise, created_by) values ($1,$2,$3,$4,$5,$6,$7,$8) returning *', [org, customerId, amount, kind, note ?? null, ref ?? null, c.wallet_paise, by ?? null])
}

/** Deduct ingredients from stock using recipes. Warns when anything drops below its par level. */
export async function deductStock(q: Queryable, org: string, order: any) {
  const used = await q.query<any>('select r.ingredient_id, sum(r.qty * oi.qty)::float as qty from order_items oi join recipes r on r.item_id = oi.item_id where oi.order_id = $1 and not oi.voided group by r.ingredient_id', [order.id])
  for (const u of used) {
    await q.query('insert into stock (outlet_id, ingredient_id, qty) values ($1,$2,$3) on conflict (outlet_id, ingredient_id) do update set qty = stock.qty + excluded.qty', [order.outlet_id, u.ingredient_id, -u.qty])
    await q.query("insert into stock_moves (org_id, outlet_id, ingredient_id, qty_delta, reason, ref) values ($1,$2,$3,$4,'sale',$5)", [org, order.outlet_id, u.ingredient_id, -u.qty, order.id])
  }
  if (used.length) {
    const low = await q.query<any>('select g.name, s.qty::float as qty, g.par_level::float as par, g.unit from stock s join ingredients g on g.id = s.ingredient_id where s.outlet_id = $1 and s.ingredient_id = any($2::uuid[]) and s.qty < g.par_level', [order.outlet_id, used.map((u) => u.ingredient_id)])
    for (const l of low) emit(org, 'stock.low', l, order.outlet_id)
  }
}
