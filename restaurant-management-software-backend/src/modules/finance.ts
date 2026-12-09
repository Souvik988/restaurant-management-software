import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { crud, optStr, paise, uuid } from '../lib/crud.js'
import { conflict, notFound } from '../lib/errors.js'
import { audit } from '../lib/audit.js'

const range = z.object({ outlet_id: uuid.optional(), from: z.string().date().optional(), to: z.string().date().optional() })

export default async function (app: FastifyInstance) {
  const db = app.db
  const read = app.guard('finance:read'), write = app.guard('finance:write')

  crud(app, { path: 'expenses', table: 'expenses', perm: 'finance', filters: ['outlet_id', 'category'], search: ['category', 'note'], sort: 'incurred_on desc, created_at desc', cols: {
    outlet_id: uuid.nullish(), category: z.string().min(2).max(40), amount_paise: z.number().int().min(1).max(1_000_000_000), note: optStr, paid_via: z.enum(['cash', 'bank', 'upi', 'card', 'credit']), incurred_on: z.string().date(),
  } })

  /** Sales, costs and profit for a period. Defaults to today (org timezone not applied; pass from/to for exact windows). */
  app.get('/api/finance/summary', { preHandler: read }, async (req) => {
    const r = range.parse(req.query)
    const from = r.from ?? new Date().toISOString().slice(0, 10), to = r.to ?? from
    const p = [req.user.org, from, to, r.outlet_id ?? null]
    const w = "o.org_id = $1 and o.business_day between $2::date and $3::date and ($4::uuid is null or o.outlet_id = $4) and o.status = 'completed'"
    const [t, methods, channels, cogs, exp] = await Promise.all([
      db.one<any>(`select count(*)::int as orders, coalesce(sum(subtotal_paise),0)::bigint as gross, coalesce(sum(discount_paise),0)::bigint as discount, coalesce(sum(service_paise),0)::bigint as service, coalesce(sum(tax_paise),0)::bigint as tax, coalesce(sum(delivery_fee_paise),0)::bigint as delivery_fee, coalesce(sum(total_paise),0)::bigint as total from orders o where ${w}`, p),
      db.query(`select p.method, coalesce(sum(p.amount_paise),0)::bigint as amount_paise from payments p join orders o on o.id = p.order_id where ${w} and p.status <> 'refunded' group by p.method order by 2 desc`, p),
      db.query(`select channel, count(*)::int as orders, coalesce(sum(total_paise),0)::bigint as revenue_paise from orders o where ${w} group by channel order by 3 desc`, p),
      db.one<any>(`select coalesce(sum(i.cost_paise * i.qty),0)::bigint as cogs from order_items i join orders o on o.id = i.order_id where ${w} and not i.voided`, p),
      db.query('select category, sum(amount_paise)::bigint as amount_paise from expenses where org_id = $1 and incurred_on between $2::date and $3::date and ($4::uuid is null or outlet_id = $4) group by category order by 2 desc', p),
    ])
    const net = t.gross - t.discount
    const expenses = exp.reduce((a: number, e: any) => a + e.amount_paise, 0)
    return { from, to, orders: t.orders, gross_paise: t.gross, discount_paise: t.discount, net_sales_paise: net, service_paise: t.service, tax_paise: t.tax, delivery_fee_paise: t.delivery_fee, total_collected_paise: t.total,
      cogs_paise: cogs.cogs, food_cost_pct: net ? Math.round((cogs.cogs / net) * 1000) / 10 : 0, gross_profit_paise: net - cogs.cogs, expenses_paise: expenses, operating_profit_paise: net - cogs.cogs - expenses, by_payment_method: methods, by_channel: channels, expenses_by_category: exp }
  })

  // GST collected by rate for returns
  app.get('/api/finance/tax', { preHandler: read }, async (req) => {
    const r = range.parse(req.query); const from = r.from ?? new Date().toISOString().slice(0, 10), to = r.to ?? from
    const rows = await db.query(`select i.tax_rate::float as rate, round(sum(i.price_paise * i.qty))::bigint as taxable_paise, round(sum(i.price_paise * i.qty * i.tax_rate / 100))::bigint as tax_paise
      from order_items i join orders o on o.id = i.order_id where o.org_id = $1 and o.status = 'completed' and o.business_day between $2::date and $3::date and ($4::uuid is null or o.outlet_id = $4) and not i.voided group by i.tax_rate order by 1`, [req.user.org, from, to, r.outlet_id ?? null])
    return { from, to, data: rows }
  })

  // Weekly cash in vs out
  app.get('/api/finance/cashflow', { preHandler: read }, async (req) => {
    const weeks = Math.min(Number((req.query as any).weeks) || 8, 26)
    const rows = await db.query(
      `with w as (select generate_series(date_trunc('week', now()) - (($2 - 1) || ' weeks')::interval, date_trunc('week', now()), interval '1 week') as start)
       select w.start::date as week,
         coalesce((select sum(amount_paise) from payments p where p.org_id = $1 and p.status <> 'refunded' and p.created_at >= w.start and p.created_at < w.start + interval '1 week'),0)::bigint as inflow_paise,
         (coalesce((select sum(amount_paise) from expenses e where e.org_id = $1 and e.incurred_on >= w.start::date and e.incurred_on < (w.start + interval '1 week')::date),0)
          + coalesce((select sum(total_paise) from purchase_orders po where po.org_id = $1 and po.status = 'received' and po.received_at >= w.start and po.received_at < w.start + interval '1 week'),0))::bigint as outflow_paise
       from w order by w.start`, [req.user.org, String(weeks)])
    return { data: rows.map((r: any) => ({ ...r, net_paise: r.inflow_paise - r.outflow_paise })) }
  })

  /* ───── cash drawer ───── */
  app.post('/api/cash/open', { preHandler: app.guard('orders:write') }, async (req, reply) => {
    const b = z.object({ outlet_id: uuid, opening_paise: paise }).parse(req.body)
    if (await db.one("select 1 from cash_sessions where outlet_id = $1 and closed_at is null", [b.outlet_id])) throw conflict('A cash drawer is already open for this outlet')
    const s = await db.one('insert into cash_sessions (org_id, outlet_id, opened_by, opening_paise) values ($1,$2,$3,$4) returning *', [req.user.org, b.outlet_id, req.user.sub, b.opening_paise])
    reply.code(201); return s
  })
  app.post('/api/cash/close', { preHandler: app.guard('orders:write') }, async (req) => {
    const b = z.object({ outlet_id: uuid, counted_paise: paise }).parse(req.body)
    const s = await db.one<any>('select * from cash_sessions where outlet_id = $1 and org_id = $2 and closed_at is null', [b.outlet_id, req.user.org])
    if (!s) throw notFound('Open cash drawer')
    const sales = (await db.one<any>("select coalesce(sum(p.amount_paise),0)::bigint as c from payments p join orders o on o.id = p.order_id where p.method = 'cash' and p.status <> 'refunded' and o.outlet_id = $1 and p.created_at >= $2", [b.outlet_id, s.opened_at]))!.c
    const cashExp = (await db.one<any>("select coalesce(sum(amount_paise),0)::bigint as c from expenses where outlet_id = $1 and paid_via = 'cash' and created_at >= $2", [b.outlet_id, s.opened_at]))!.c
    const expected = s.opening_paise + sales - cashExp
    const out = await db.one<any>('update cash_sessions set closed_at = now(), closing_counted_paise = $2, expected_paise = $3 where id = $1 returning *', [s.id, b.counted_paise, expected])
    await audit(db, req, 'cash.close', 'cash_sessions', s.id, { variance_paise: b.counted_paise - expected })
    return { ...out, variance_paise: b.counted_paise - expected }
  })

  // Z-report / day close: blocked while orders are still open
  app.post('/api/finance/day-close', { preHandler: write }, async (req) => {
    const b = z.object({ outlet_id: uuid, day: z.string().date().optional() }).parse(req.body)
    const open = (await db.one<any>("select count(*)::int as n from orders where outlet_id = $1 and org_id = $2 and status not in ('completed','cancelled')", [b.outlet_id, req.user.org]))!.n
    if (open) throw conflict(`${open} order${open > 1 ? 's are' : ' is'} still open. Settle or cancel them first.`)
    const day = b.day ?? new Date().toISOString().slice(0, 10)
    const rows = await db.query<any>("select coalesce(sum(total_paise),0)::bigint as sales, count(*)::int as orders from orders where outlet_id = $1 and org_id = $2 and business_day = $3 and status = 'completed'", [b.outlet_id, req.user.org, day])
    await audit(db, req, 'day.close', 'outlets', b.outlet_id, { day, ...rows[0] })
    return { day, closed: true, ...rows[0] }
  })

  // Aggregator payout check: what they should pay after commission vs what you report receiving
  app.get('/api/finance/reconciliation', { preHandler: read }, async (req) => {
    const r = range.parse(req.query); const from = r.from ?? new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10), to = r.to ?? new Date().toISOString().slice(0, 10)
    const org = await db.one<any>('select settings from orgs where id = $1', [req.user.org])
    const rates: Record<string, number> = { swiggy: 22, zomato: 22, ondc: 8, magicpin: 15, ...(org?.settings?.commission_pct ?? {}) }
    const rows = await db.query<any>("select channel, count(*)::int as orders, sum(total_paise)::bigint as gross_paise from orders where org_id = $1 and status = 'completed' and business_day between $2::date and $3::date and channel in ('swiggy','zomato','ondc','magicpin') group by channel", [req.user.org, from, to])
    return { from, to, data: rows.map((x) => ({ ...x, commission_pct: rates[x.channel], expected_payout_paise: Math.round(x.gross_paise * (1 - rates[x.channel] / 100 * 1.18)) })) }
  })
}
