import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { crud, optStr, paise, str, uuid } from '../lib/crud.js'
import { badRequest, conflict, notFound } from '../lib/errors.js'
import { audit } from '../lib/audit.js'
import { emit } from '../lib/events.js'
import type { Queryable } from '../db/index.js'

export default async function (app: FastifyInstance) {
  const db = app.db
  // Every dish's recipe in one call (dish -> ingredient lines), for the recipe-costing screen
  app.get('/api/recipes', { preHandler: app.guard('inventory:read') }, async (req) => ({
    data: await db.query('select r.item_id, g.name as ingredient, r.qty::float as qty, g.unit, g.cost_paise from recipes r join ingredients g on g.id = r.ingredient_id join menu_items m on m.id = r.item_id where m.org_id = $1 order by r.item_id', [req.user.org]),
  }))
  const read = app.guard('inventory:read'), write = app.guard('inventory:write')

  crud(app, { path: 'vendors', table: 'vendors', perm: 'inventory', filters: ['is_active', 'category'], search: ['name', 'phone'], sort: 'name', cols: {
    name: str, phone: optStr, category: optStr, lead_days: z.number().int().min(0).max(60), rating: z.number().min(0).max(5), is_active: z.boolean(),
  } })
  crud(app, { path: 'ingredients', table: 'ingredients', perm: 'inventory', filters: ['vendor_id'], search: ['name'], sort: 'name', cols: {
    name: str, unit: z.enum(['kg', 'g', 'l', 'ml', 'pc', 'dozen', 'pack']), cost_paise: paise, par_level: z.number().min(0), vendor_id: uuid.nullish(), shelf_life_days: z.number().int().min(0).nullish(),
  } })

  const move = async (q: Queryable, org: string, outlet: string, ing: string, delta: number, reason: string, by: string, ref?: string, note?: string) => {
    await q.query('insert into stock (outlet_id, ingredient_id, qty) values ($1,$2,$3) on conflict (outlet_id, ingredient_id) do update set qty = stock.qty + excluded.qty', [outlet, ing, delta])
    await q.query('insert into stock_moves (org_id, outlet_id, ingredient_id, qty_delta, reason, ref, note, created_by) values ($1,$2,$3,$4,$5,$6,$7,$8)', [org, outlet, ing, delta, reason, ref ?? null, note ?? null, by.startsWith('api:') ? null : by])
  }
  const ownsOutlet = async (q: Queryable, org: string, outlet: string) => { if (!(await q.one('select 1 from outlets where id = $1 and org_id = $2', [outlet, org]))) throw notFound('Outlet') }

  // Current stock with days of cover
  app.get('/api/stock', { preHandler: read }, async (req) => {
    const outlet = z.object({ outlet_id: uuid }).parse(req.query).outlet_id
    await ownsOutlet(db, req.user.org, outlet)
    const rows = await db.query(
      `select g.id, g.name, g.unit, g.cost_paise, g.par_level::float as par, coalesce(s.qty,0)::float as qty, v.name as vendor,
              coalesce(u.per_day,0)::float as per_day,
              case when coalesce(u.per_day,0) > 0 then round((coalesce(s.qty,0) / u.per_day)::numeric, 1)::float end as days_cover,
              (coalesce(s.qty,0) < g.par_level) as low
         from ingredients g left join stock s on s.ingredient_id = g.id and s.outlet_id = $2 left join vendors v on v.id = g.vendor_id
         left join (select ingredient_id, -sum(qty_delta) / 14.0 as per_day from stock_moves where outlet_id = $2 and reason = 'sale' and created_at > now() - interval '14 days' group by ingredient_id) u on u.ingredient_id = g.id
        where g.org_id = $1 order by low desc, g.name`, [req.user.org, outlet])
    return { data: rows }
  })

  app.post('/api/stock/wastage', { preHandler: write }, async (req, reply) => {
    const b = z.object({ outlet_id: uuid, ingredient_id: uuid, qty: z.number().positive().max(100000), reason: z.enum(['spoilage', 'spill', 'return', 'prep', 'expired', 'other']), note: z.string().max(200).optional() }).parse(req.body)
    await db.tx(async (q) => { await ownsOutlet(q, req.user.org, b.outlet_id); await move(q, req.user.org, b.outlet_id, b.ingredient_id, -b.qty, 'wastage', req.user.sub, undefined, `${b.reason}${b.note ? ': ' + b.note : ''}`) })
    await audit(db, req, 'stock.wastage', 'ingredients', b.ingredient_id, b as any)
    reply.code(201); return { ok: true }
  })
  app.get('/api/stock/wastage', { preHandler: read }, async (req) => {
    const rows = await db.query(`select g.name, g.unit, round(-sum(m.qty_delta)::numeric, 2)::float as qty, round(-sum(m.qty_delta * g.cost_paise))::int as value_paise, count(*)::int as entries
      from stock_moves m join ingredients g on g.id = m.ingredient_id where m.org_id = $1 and m.reason = 'wastage' and m.created_at > now() - interval '30 days' group by g.name, g.unit order by value_paise desc`, [req.user.org])
    return { days: 30, data: rows }
  })

  // Physical count: posts the difference as a 'count' move and reports shrinkage value
  app.post('/api/stock/count', { preHandler: write }, async (req) => {
    const b = z.object({ outlet_id: uuid, lines: z.array(z.object({ ingredient_id: uuid, counted: z.number().min(0) })).min(1).max(500) }).parse(req.body)
    const out = await db.tx(async (q) => {
      await ownsOutlet(q, req.user.org, b.outlet_id)
      const res: any[] = []
      for (const l of b.lines) {
        const row = await q.one<any>('select g.name, g.unit, g.cost_paise, coalesce(s.qty,0)::float as expected from ingredients g left join stock s on s.ingredient_id = g.id and s.outlet_id = $2 where g.id = $1 and g.org_id = $3', [l.ingredient_id, b.outlet_id, req.user.org])
        if (!row) throw notFound('Ingredient')
        const diff = Math.round((l.counted - row.expected) * 1000) / 1000
        if (diff !== 0) await move(q, req.user.org, b.outlet_id, l.ingredient_id, diff, 'count', req.user.sub, undefined, 'stock count')
        res.push({ ingredient_id: l.ingredient_id, name: row.name, unit: row.unit, expected: row.expected, counted: l.counted, variance: diff, variance_paise: Math.round(diff * row.cost_paise) })
      }
      return res
    })
    await audit(db, req, 'stock.count', 'stock', b.outlet_id, { lines: b.lines.length })
    return { lines: out, shrinkage_paise: out.filter((l) => l.variance_paise < 0).reduce((a, l) => a + l.variance_paise, 0) }
  })

  // Move stock between outlets (central kitchen → store)
  app.post('/api/stock/transfer', { preHandler: write }, async (req, reply) => {
    const b = z.object({ from_outlet_id: uuid, to_outlet_id: uuid, ingredient_id: uuid, qty: z.number().positive() }).parse(req.body)
    if (b.from_outlet_id === b.to_outlet_id) throw badRequest('Pick two different outlets')
    await db.tx(async (q) => {
      await ownsOutlet(q, req.user.org, b.from_outlet_id); await ownsOutlet(q, req.user.org, b.to_outlet_id)
      const have = await q.one<any>('select qty::float as qty from stock where outlet_id = $1 and ingredient_id = $2', [b.from_outlet_id, b.ingredient_id])
      if (!have || have.qty < b.qty) throw conflict('Not enough stock to transfer')
      await move(q, req.user.org, b.from_outlet_id, b.ingredient_id, -b.qty, 'transfer', req.user.sub, b.to_outlet_id)
      await move(q, req.user.org, b.to_outlet_id, b.ingredient_id, b.qty, 'transfer', req.user.sub, b.from_outlet_id)
    })
    reply.code(201); return { ok: true }
  })

  /* ───── purchase orders ───── */
  app.get('/api/purchase-orders', { preHandler: read }, async (req) => {
    const rows = await db.query(`select p.*, v.name as vendor_name, (select count(*)::int from purchase_order_lines l where l.po_id = p.id) as lines from purchase_orders p join vendors v on v.id = p.vendor_id where p.org_id = $1 order by p.created_at desc limit 200`, [req.user.org])
    return { data: rows }
  })
  app.get('/api/purchase-orders/:id', { preHandler: read }, async (req) => {
    const p = await db.one<any>('select p.*, v.name as vendor_name from purchase_orders p join vendors v on v.id = p.vendor_id where p.id = $1 and p.org_id = $2', [(req.params as any).id, req.user.org])
    if (!p) throw notFound('Purchase order')
    return { ...p, lines: await db.query('select l.*, g.name, g.unit from purchase_order_lines l join ingredients g on g.id = l.ingredient_id where l.po_id = $1', [p.id]) }
  })
  app.post('/api/purchase-orders', { preHandler: write }, async (req, reply) => {
    const b = z.object({ outlet_id: uuid, vendor_id: uuid, expected_on: z.string().date().optional(), lines: z.array(z.object({ ingredient_id: uuid, qty: z.number().positive(), unit_cost_paise: paise.optional() })).min(1).max(100), send: z.boolean().default(false) }).parse(req.body)
    const po = await db.tx(async (q) => {
      await ownsOutlet(q, req.user.org, b.outlet_id)
      if (!(await q.one('select 1 from vendors where id = $1 and org_id = $2', [b.vendor_id, req.user.org]))) throw notFound('Vendor')
      const p = await q.one<any>('insert into purchase_orders (org_id, outlet_id, vendor_id, status, expected_on, created_by) values ($1,$2,$3,$4,$5,$6) returning *', [req.user.org, b.outlet_id, b.vendor_id, b.send ? 'sent' : 'draft', b.expected_on ?? null, req.user.sub])
      let total = 0
      for (const l of b.lines) {
        const g = await q.one<any>('select cost_paise from ingredients where id = $1 and org_id = $2', [l.ingredient_id, req.user.org])
        if (!g) throw notFound('Ingredient')
        const cost = l.unit_cost_paise ?? g.cost_paise; total += Math.round(cost * l.qty)
        await q.query('insert into purchase_order_lines (po_id, ingredient_id, qty, unit_cost_paise) values ($1,$2,$3,$4)', [p.id, l.ingredient_id, l.qty, cost])
      }
      await q.query('update purchase_orders set total_paise = $2 where id = $1', [p.id, total])
      return { ...p, total_paise: total }
    })
    reply.code(201); return po
  })
  // Receiving goods: adds stock and updates ingredient cost to the latest price paid
  app.post('/api/purchase-orders/:id/receive', { preHandler: write }, async (req) => {
    const id = (req.params as any).id
    const b = z.object({ lines: z.array(z.object({ ingredient_id: uuid, received_qty: z.number().min(0) })).optional() }).parse(req.body ?? {})
    await db.tx(async (q) => {
      const p = await q.one<any>('select * from purchase_orders where id = $1 and org_id = $2 for update', [id, req.user.org])
      if (!p) throw notFound('Purchase order')
      if (p.status === 'received' || p.status === 'cancelled') throw conflict(`This order is already ${p.status}`)
      const lines = await q.query<any>('select * from purchase_order_lines where po_id = $1', [id])
      for (const l of lines) {
        const got = b.lines?.find((x) => x.ingredient_id === l.ingredient_id)?.received_qty ?? Number(l.qty)
        await q.query('update purchase_order_lines set received_qty = $2 where id = $1', [l.id, got])
        if (got > 0) { await move(q, req.user.org, p.outlet_id, l.ingredient_id, got, 'purchase', req.user.sub, id); await q.query('update ingredients set cost_paise = $2 where id = $1', [l.ingredient_id, l.unit_cost_paise]) }
      }
      await q.query("update purchase_orders set status = 'received', received_at = now() where id = $1", [id])
    })
    emit(req.user.org, 'po.received', { id })
    return { ok: true }
  })

  // Auto-reorder: what to buy, grouped by vendor
  app.get('/api/reorder', { preHandler: read }, async (req) => {
    const outlet = z.object({ outlet_id: uuid }).parse(req.query).outlet_id
    const rows = await db.query<any>(
      `select g.id as ingredient_id, g.name, g.unit, g.cost_paise, g.vendor_id, v.name as vendor, coalesce(s.qty,0)::float as qty, g.par_level::float as par,
              coalesce(u.per_day,0)::float as per_day,
              ceil(greatest(0, g.par_level * 1.1 - coalesce(s.qty,0)))::float as suggest_qty
         from ingredients g left join stock s on s.ingredient_id = g.id and s.outlet_id = $2 left join vendors v on v.id = g.vendor_id
         left join (select ingredient_id, -sum(qty_delta) / 14.0 as per_day from stock_moves where outlet_id = $2 and reason = 'sale' and created_at > now() - interval '14 days' group by ingredient_id) u on u.ingredient_id = g.id
        where g.org_id = $1 and coalesce(s.qty,0) < g.par_level order by (coalesce(s.qty,0) / nullif(u.per_day,0)) nulls last`, [req.user.org, outlet])
    const byVendor: Record<string, any> = {}
    for (const r of rows) { const k = r.vendor ?? 'No vendor'; (byVendor[k] ??= { vendor_id: r.vendor_id, vendor: k, total_paise: 0, lines: [] }); byVendor[k].lines.push(r); byVendor[k].total_paise += Math.round(r.suggest_qty * r.cost_paise) }
    return { items: rows, by_vendor: Object.values(byVendor) }
  })

  // Vendor scorecard computed from real receipts
  app.get('/api/vendors/scorecard', { preHandler: read }, async (req) => {
    const rows = await db.query(
      `select v.id, v.name, v.category, v.lead_days, count(distinct p.id)::int as orders, coalesce(sum(p.total_paise),0)::bigint as spend_paise,
              coalesce(round(100.0 * sum(least(l.received_qty, l.qty)) / nullif(sum(l.qty),0))::int, 100) as fill_rate_pct,
              coalesce(round(100.0 * count(distinct p.id) filter (where p.received_at::date <= coalesce(p.expected_on, p.received_at::date)) / nullif(count(distinct p.id) filter (where p.received_at is not null),0))::int, 100) as on_time_pct
         from vendors v left join purchase_orders p on p.vendor_id = v.id and p.status = 'received' left join purchase_order_lines l on l.po_id = p.id where v.org_id = $1 group by v.id order by spend_paise desc`, [req.user.org])
    return { data: rows }
  })
}
