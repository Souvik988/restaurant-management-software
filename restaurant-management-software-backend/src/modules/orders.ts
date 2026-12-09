import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { uuid, paise } from '../lib/crud.js'
import { badRequest, conflict, forbidden, notFound } from '../lib/errors.js'
import { audit } from '../lib/audit.js'
import { discountCap } from '../lib/permissions.js'
import { emit } from '../lib/events.js'
import { deductStock, fireKot, loadOrder, orgSettings, recalc, validateCoupon, walletTx } from '../lib/orders.js'
import type { Queryable } from '../db/index.js'

const CHANNELS = ['pos', 'qr', 'app', 'website', 'swiggy', 'zomato', 'ondc', 'magicpin', 'phone'] as const
const itemIn = z.object({ item_id: uuid, qty: z.number().int().min(1).max(99), note: z.string().max(200).optional(), modifier_ids: z.array(uuid).max(20).optional() })
const isManager = (role: string) => ['owner', 'admin', 'manager'].includes(role)

export default async function (app: FastifyInstance) {
  const db = app.db
  const read = app.guard('orders:read'), write = app.guard('orders:write')

  /** Resolve menu lines against the live menu (never trust client prices). */
  async function buildLines(q: Queryable, org: string, outletId: string, items: z.infer<typeof itemIn>[]) {
    const ids = [...new Set(items.map((i) => i.item_id))]
    const menu = await q.query<any>(
      `select i.*, oi.price_override_paise, coalesce(oi.is_available, true) as outlet_ok from menu_items i left join outlet_items oi on oi.item_id = i.id and oi.outlet_id = $2 where i.id = any($1::uuid[]) and i.org_id = $3`, [ids, outletId, org])
    const byId = new Map(menu.map((m) => [m.id, m]))
    const modIds = items.flatMap((i) => i.modifier_ids ?? [])
    const mods = modIds.length ? await q.query<any>('select m.id, m.name, m.price_paise, g.item_id from modifiers m join modifier_groups g on g.id = m.group_id where m.id = any($1::uuid[]) and g.org_id = $2', [modIds, org]) : []
    return items.map((l) => {
      const m = byId.get(l.item_id)
      if (!m) throw badRequest('One of the dishes is not on the menu')
      if (!m.is_available || !m.outlet_ok) throw conflict(`${m.name} is sold out right now`)
      const chosen = (l.modifier_ids ?? []).map((id) => { const x = mods.find((y) => y.id === id && y.item_id === m.id); if (!x) throw badRequest(`Invalid option for ${m.name}`); return { id: x.id, name: x.name, price_paise: x.price_paise } })
      return { item_id: m.id, name: m.name, station: m.station, qty: l.qty, price_paise: m.price_override_paise ?? m.price_paise, cost_paise: m.cost_paise, tax_rate: Number(m.tax_rate), note: l.note ?? null, modifiers: chosen }
    })
  }
  const insertLines = async (q: Queryable, orderId: string, lines: any[]) => {
    for (const l of lines) await q.query('insert into order_items (order_id, item_id, name, station, qty, price_paise, cost_paise, tax_rate, note, modifiers) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)', [orderId, l.item_id, l.name, l.station, l.qty, l.price_paise, l.cost_paise, l.tax_rate, l.note, JSON.stringify(l.modifiers)])
  }

  /* ───────────── create ───────────── */
  app.post('/api/orders', { preHandler: write }, async (req, reply) => {
    const b = z.object({
      outlet_id: uuid, type: z.enum(['dine_in', 'takeaway', 'delivery']).default('dine_in'), channel: z.enum(CHANNELS).default('pos'),
      table_id: uuid.optional(), customer_id: uuid.optional(), customer: z.object({ name: z.string().min(1).max(80), phone: z.string().regex(/^\+?\d{8,15}$/) }).optional(),
      guests: z.number().int().min(1).max(100).optional(), notes: z.string().max(500).optional(), coupon_code: z.string().max(30).optional(),
      discount_percent: z.number().min(0).max(100).optional(), waive_service: z.boolean().optional(),
      delivery_address: z.object({ line1: z.string().min(3), pincode: z.string().optional(), lat: z.number().optional(), lng: z.number().optional(), landmark: z.string().optional() }).optional(),
      delivery_fee_paise: paise.optional(), external_ref: z.string().max(80).optional(), items: z.array(itemIn).min(1).max(80),
    }).parse(req.body)
    if (b.type === 'delivery' && !b.delivery_address) throw badRequest('Delivery orders need an address')
    if (b.discount_percent && b.discount_percent > (discountCap[req.user.role] ?? 0)) throw forbidden(`Your role can give up to ${discountCap[req.user.role] ?? 0}% discount. Ask a manager.`)

    const id = await db.tx(async (q) => {
      const outlet = await q.one<any>('select id from outlets where id = $1 and org_id = $2 and is_active', [b.outlet_id, req.user.org])
      if (!outlet) throw notFound('Outlet')
      if (req.user.outlets.length && !req.user.outlets.includes(b.outlet_id) && !isManager(req.user.role)) throw forbidden('You are not assigned to this outlet')
      if (b.table_id) { const t = await q.one('select 1 from dining_tables where id = $1 and outlet_id = $2', [b.table_id, b.outlet_id]); if (!t) throw notFound('Table') }

      let customerId = b.customer_id ?? null
      if (customerId && !(await q.one('select 1 from customers where id = $1 and org_id = $2', [customerId, req.user.org]))) throw notFound('Customer')
      if (!customerId && b.customer) customerId = (await q.one<any>('insert into customers (org_id, name, phone) values ($1,$2,$3) on conflict (org_id, phone) do update set name = excluded.name returning id', [req.user.org, b.customer.name, b.customer.phone]))!.id

      const lines = await buildLines(q, req.user.org, b.outlet_id, b.items)
      const sub = lines.reduce((a, l) => a + (l.price_paise + l.modifiers.reduce((x: number, m: any) => x + m.price_paise, 0)) * l.qty, 0)
      if (b.coupon_code) await validateCoupon(q, req.user.org, b.coupon_code, { subtotal: sub, customer_id: customerId, channel: b.channel })

      const st = await orgSettings(q, req.user.org)
      const day = (await q.one<any>('select (now() at time zone $1)::date as d', [st.timezone]))!.d
      const top = (await q.one<any>('select coalesce(max(number),0)::int as m from orders where outlet_id = $1 and business_day = $2', [b.outlet_id, day]))!.m
      const n = (await q.one<any>('insert into order_counters (outlet_id, day, n) values ($1,$2,$3 + 1) on conflict (outlet_id, day) do update set n = greatest(order_counters.n, $3) + 1 returning n', [b.outlet_id, day, top]))!.n
      const online = ['app', 'website', 'swiggy', 'zomato', 'ondc', 'magicpin'].includes(b.channel)
      const meta = { discount_percent: b.discount_percent, waive_service: b.waive_service, delivery_fee_paise: b.delivery_fee_paise }
      const o = await q.one<any>(
        `insert into orders (org_id, outlet_id, number, business_day, channel, type, status, table_id, customer_id, guests, server_id, notes, coupon_code, delivery_address, external_ref, meta)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16) returning id`,
        [req.user.org, b.outlet_id, n, day, b.channel, b.type, online ? 'placed' : 'open', b.table_id ?? null, customerId, b.guests ?? null, req.user.role === 'api' ? null : req.user.sub, b.notes ?? null, b.coupon_code?.toUpperCase() ?? null, b.delivery_address ? JSON.stringify(b.delivery_address) : null, b.external_ref ?? null, JSON.stringify(meta)])
      await insertLines(q, o.id, lines)
      await recalc(q, o.id)
      if (b.table_id) await q.query("update dining_tables set status = 'seated' where id = $1 and status in ('free','reserved','cleaning')", [b.table_id])
      if (b.type === 'delivery') await q.query('insert into deliveries (org_id, order_id, fee_paise) values ($1,$2,$3)', [req.user.org, o.id, b.delivery_fee_paise ?? 0])
      return o.id as string
    })
    const order = await loadOrder(db, id, req.user.org)
    emit(req.user.org, 'order.created', { id, number: order.number, channel: order.channel, total_paise: order.total_paise }, order.outlet_id)
    await audit(db, req, 'order.create', 'orders', id, { number: order.number, channel: order.channel })
    reply.code(201); return order
  })

  /* ───────────── read ───────────── */
  app.get('/api/orders', { preHandler: read }, async (req) => {
    const q = req.query as Record<string, string>
    const where = ['o.org_id = $1']; const p: unknown[] = [req.user.org]
    for (const f of ['outlet_id', 'status', 'channel', 'type', 'customer_id']) if (q[f]) { p.push(q[f]); where.push(`o.${f}::text = $${p.length}`) }
    if (q.from) { p.push(q.from); where.push(`o.created_at >= $${p.length}`) }
    if (q.to) { p.push(q.to); where.push(`o.created_at < $${p.length}`) }
    if (q.open === '1') where.push("o.status not in ('completed','cancelled')")
    if (q.q) { p.push(`%${q.q}%`); where.push(`(o.number::text ilike $${p.length} or c.name ilike $${p.length} or c.phone ilike $${p.length})`) }
    const limit = Math.max(1, Math.min(Math.trunc(Number(q.limit)) || 50, 200)), offset = Math.max(Math.trunc(Number(q.offset)) || 0, 0)
    const total = (await db.one<any>(`select count(*)::int as n from orders o left join customers c on c.id = o.customer_id where ${where.join(' and ')}`, p))!.n
    const rows = await db.query(`select o.id, o.number, o.channel, o.type, o.status, o.total_paise, o.paid_paise, o.created_at, o.outlet_id, t.name as table_name, c.name as customer_name,
        (select count(*)::int from order_items i where i.order_id = o.id and not i.voided) as item_count
        from orders o left join dining_tables t on t.id = o.table_id left join customers c on c.id = o.customer_id where ${where.join(' and ')} order by o.created_at desc limit ${limit} offset ${offset}`, p)
    return { data: rows, total, limit, offset }
  })
  app.get('/api/orders/:id', { preHandler: read }, async (req) => loadOrder(db, (req.params as any).id, req.user.org))

  /* ───────────── edit ───────────── */
  const editable = async (q: Queryable, id: string, org: string) => {
    const o = await q.one<any>('select * from orders where id = $1 and org_id = $2', [id, org])
    if (!o) throw notFound('Order')
    if (['completed', 'cancelled'].includes(o.status)) throw conflict('This order is already closed')
    return o
  }

  app.post('/api/orders/:id/items', { preHandler: write }, async (req) => {
    const id = (req.params as any).id
    const b = z.object({ items: z.array(itemIn).min(1).max(80) }).parse(req.body)
    await db.tx(async (q) => {
      const o = await editable(q, id, req.user.org)
      await insertLines(q, id, await buildLines(q, req.user.org, o.outlet_id, b.items))
      await recalc(q, id)
    })
    const order = await loadOrder(db, id, req.user.org)
    emit(req.user.org, 'order.updated', { id, number: order.number }, order.outlet_id)
    return order
  })

  app.patch('/api/orders/:id', { preHandler: write }, async (req) => {
    const id = (req.params as any).id
    const b = z.object({ notes: z.string().max(500).nullish(), guests: z.number().int().min(1).max(100).optional(), table_id: uuid.nullish(), customer_id: uuid.nullish(),
      coupon_code: z.string().max(30).nullish(), discount_percent: z.number().min(0).max(100).optional(), waive_service: z.boolean().optional() }).parse(req.body)
    if (b.discount_percent && b.discount_percent > (discountCap[req.user.role] ?? 0)) throw forbidden(`Your role can give up to ${discountCap[req.user.role] ?? 0}% discount. Ask a manager.`)
    await db.tx(async (q) => {
      const o = await editable(q, id, req.user.org)
      if (b.coupon_code) { const sub = (await q.one<any>('select coalesce(sum(price_paise*qty),0)::int as s from order_items where order_id = $1 and not voided', [id]))!.s; await validateCoupon(q, req.user.org, b.coupon_code, { subtotal: sub, customer_id: b.customer_id ?? o.customer_id, channel: o.channel }) }
      const meta = { ...(o.meta ?? {}), ...(b.discount_percent !== undefined ? { discount_percent: b.discount_percent } : {}), ...(b.waive_service !== undefined ? { waive_service: b.waive_service } : {}) }
      await q.query('update orders set notes = coalesce($2, notes), guests = coalesce($3, guests), table_id = coalesce($4, table_id), customer_id = coalesce($5, customer_id), coupon_code = case when $6::boolean then $7 else coupon_code end, meta = $8 where id = $1',
        [id, b.notes ?? null, b.guests ?? null, b.table_id ?? null, b.customer_id ?? null, b.coupon_code !== undefined, b.coupon_code ? b.coupon_code.toUpperCase() : null, JSON.stringify(meta)])
      await recalc(q, id)
    })
    await audit(db, req, 'order.edit', 'orders', id, b as any)
    return loadOrder(db, id, req.user.org)
  })

  app.post('/api/orders/:id/kot', { preHandler: write }, async (req) => {
    const id = (req.params as any).id
    const kots = await db.tx((q) => fireKot(q, req.user.org, id))
    return { kots, sent: kots.reduce((a, k) => a + k.items.length, 0) }
  })

  app.post('/api/orders/:id/items/:itemId/void', { preHandler: write }, async (req) => {
    const { id, itemId } = req.params as any
    const b = z.object({ reason: z.string().min(3).max(200).optional() }).parse(req.body ?? {})
    await db.tx(async (q) => {
      await editable(q, id, req.user.org)
      const it = await q.one<any>('select * from order_items where id = $1 and order_id = $2', [itemId, id])
      if (!it) throw notFound('Item')
      if (it.kot_id) {
        if (!isManager(req.user.role)) throw forbidden('Only a manager can void an item that is already in the kitchen')
        if (!b.reason) throw badRequest('Give a reason for the void')
        await q.query('update order_items set voided = true, void_reason = $2 where id = $1', [itemId, b.reason])
      } else await q.query('delete from order_items where id = $1', [itemId])
      await recalc(q, id)
    })
    await audit(db, req, 'order.void_item', 'order_items', itemId, { reason: b.reason })
    return loadOrder(db, id, req.user.org)
  })

  app.patch('/api/orders/:id/items/:itemId', { preHandler: app.guard('kitchen:write') }, async (req) => {
    const { id, itemId } = req.params as any
    const b = z.object({ done: z.boolean() }).parse(req.body)
    const r = await db.one('update order_items set done = $3 where id = $1 and order_id = $2 and exists (select 1 from orders where id = $2 and org_id = $4) returning id', [itemId, id, b.done, req.user.org])
    if (!r) throw notFound('Item')
    return { ok: true }
  })

  /* ───────────── status & cancel ───────────── */
  const flow: Record<string, string[]> = {
    placed: ['accepted', 'cancelled'], accepted: ['preparing', 'cancelled'], preparing: ['ready', 'cancelled'], open: ['preparing', 'cancelled'],
    ready: ['out_for_delivery', 'served', 'completed'], out_for_delivery: ['completed'], served: ['completed'],
  }
  app.post('/api/orders/:id/status', { preHandler: write }, async (req) => {
    const id = (req.params as any).id
    const b = z.object({ status: z.enum(['accepted', 'preparing', 'ready', 'out_for_delivery', 'served', 'completed', 'cancelled']), reason: z.string().max(200).optional(), prep_minutes: z.number().int().min(1).max(180).optional() }).parse(req.body)
    await db.tx(async (q) => {
      const o = await q.one<any>('select * from orders where id = $1 and org_id = $2 for update', [id, req.user.org])
      if (!o) throw notFound('Order')
      if (!(flow[o.status] ?? []).includes(b.status)) throw conflict(`An order that is ${o.status.replace(/_/g, ' ')} cannot move to ${b.status.replace(/_/g, ' ')}`)
      if (b.status === 'completed' && o.paid_paise < o.total_paise && !['swiggy', 'zomato', 'ondc', 'magicpin'].includes(o.channel) && o.type !== 'delivery') throw badRequest('Collect payment before completing this order')
      if (b.status === 'cancelled') {
        if (!b.reason) throw badRequest('Give a reason for cancelling')
        if (o.paid_paise > 0 && !isManager(req.user.role)) throw forbidden('A manager must cancel a paid order')
        await q.query("update orders set status='cancelled', cancel_reason=$2, closed_at=now(), updated_at=now() where id=$1", [id, b.reason])
        await q.query("update kots set status='cancelled' where order_id=$1 and status in ('new','cooking')", [id])
        if (o.table_id) await q.query("update dining_tables set status='free' where id=$1 and not exists (select 1 from orders where table_id=$1 and id<>$2 and status not in ('completed','cancelled'))", [o.table_id, id])
        return
      }
      if (b.status === 'accepted') { await q.query("update orders set status='accepted', updated_at=now() where id=$1", [id]); await fireKot(q, req.user.org, id); return }
      await q.query('update orders set status=$2, updated_at=now() where id=$1', [id, b.status])
      if (b.status === 'completed') await finish(q, req.user.org, { ...o, status: 'completed' })
    })
    const order = await loadOrder(db, id, req.user.org)
    emit(req.user.org, 'order.updated', { id, number: order.number, status: order.status }, order.outlet_id)
    await audit(db, req, `order.${b.status}`, 'orders', id, { reason: b.reason })
    return order
  })

  /* ───────────── payment ───────────── */
  const pay = z.object({ payments: z.array(z.object({ method: z.enum(['cash', 'card', 'upi', 'wallet', 'online', 'credit', 'other']), amount_paise: z.number().int().positive().max(100_000_000), reference: z.string().max(80).optional() })).min(1).max(6) })
  async function finish(q: Queryable, org: string, o: any) {
    await q.query("update orders set status='completed', closed_at=now() where id=$1", [o.id])
    if (o.table_id) await q.query("update dining_tables set status='cleaning' where id=$1 and not exists (select 1 from orders where table_id=$1 and id<>$2 and status not in ('completed','cancelled'))", [o.table_id, o.id])
    await q.query("update kots set status='served', served_at=now() where order_id=$1 and status <> 'cancelled'", [o.id])
    const fresh = await q.one<any>('select * from orders where id = $1', [o.id])
    if (fresh.customer_id) await q.query('update customers set visits = visits + 1, spend_paise = spend_paise + $2, points = points + $3, last_order_at = now() where id = $1', [fresh.customer_id, fresh.total_paise, Math.floor(fresh.total_paise / 1000)])
    if (fresh.coupon_code) await q.query('update coupons set used_count = used_count + 1 where org_id = $1 and upper(code) = upper($2)', [org, fresh.coupon_code])
    await deductStock(q, org, fresh)
  }
  app.post('/api/orders/:id/pay', { preHandler: write }, async (req) => {
    const id = (req.params as any).id
    const b = pay.parse(req.body)
    let change = 0
    await db.tx(async (q) => {
      const o = await q.one<any>('select * from orders where id = $1 and org_id = $2 for update', [id, req.user.org])
      if (!o) throw notFound('Order')
      if (['completed', 'cancelled'].includes(o.status)) throw conflict('This order is already closed')
      const live = (await q.one<any>('select count(*)::int as n from order_items where order_id = $1 and not voided', [id]))!.n
      if (!live) throw badRequest('Add at least one item before taking payment')
      await fireKot(q, req.user.org, id)
      let remaining = o.total_paise - o.paid_paise
      for (const p of b.payments) {
        if (remaining <= 0) throw badRequest('This bill is already fully paid')
        let amt = p.amount_paise
        if (amt > remaining) { if (p.method !== 'cash') throw badRequest(`${p.method.toUpperCase()} amount is more than the balance (₹${remaining / 100})`); change += amt - remaining; amt = remaining }
        if (p.method === 'wallet') { if (!o.customer_id) throw badRequest('Attach a customer to pay with wallet'); await walletTx(q, req.user.org, o.customer_id, -amt, 'spend', `Order #${o.number}`, id, req.user.sub) }
        await q.query('insert into payments (org_id, order_id, method, amount_paise, reference) values ($1,$2,$3,$4,$5)', [req.user.org, id, p.method, amt, p.reference ?? null])
        remaining -= amt
      }
      await q.query('update orders set paid_paise = total_paise - $2, updated_at = now() where id = $1', [id, remaining])
      if (remaining === 0) await finish(q, req.user.org, o)
    })
    const order = await loadOrder(db, id, req.user.org)
    emit(req.user.org, 'order.paid', { id, number: order.number, total_paise: order.total_paise, status: order.status }, order.outlet_id)
    await audit(db, req, 'order.pay', 'orders', id, { methods: b.payments.map((p) => p.method) })
    return { ...order, change_paise: change }
  })

  /* ───────────── coupons check (cart screen) ───────────── */
  app.post('/api/coupons/validate', { preHandler: read }, async (req) => {
    const b = z.object({ code: z.string().min(1).max(30), subtotal_paise: paise, customer_id: uuid.optional(), channel: z.enum(CHANNELS).default('pos') }).parse(req.body)
    const c = await validateCoupon(db, req.user.org, b.code, { subtotal: b.subtotal_paise, customer_id: b.customer_id, channel: b.channel })
    const { couponDiscount } = await import('../lib/money.js')
    return { valid: true, code: c.code, description: c.description, ...couponDiscount(c, b.subtotal_paise) }
  })
}
