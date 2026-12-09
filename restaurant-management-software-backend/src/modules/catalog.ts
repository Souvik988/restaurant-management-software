import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { crud, optStr, paise, str, uuid } from '../lib/crud.js'
import { notFound } from '../lib/errors.js'
import { audit } from '../lib/audit.js'

const STATIONS = ['Tandoor', 'Curry', 'Wok', 'Grill', 'Cold', 'Bar', 'Pastry'] as const

export default async function (app: FastifyInstance) {
  const db = app.db

  crud(app, { path: 'outlets', table: 'outlets', perm: 'outlets', filters: ['is_active'], search: ['name', 'city'], sort: 'name', cols: {
    name: str, code: z.string().min(1).max(12), city: optStr, address: optStr, phone: optStr, lat: z.number().min(-90).max(90).nullish(), lng: z.number().min(-180).max(180).nullish(),
    is_active: z.boolean(), opens_at: z.string().max(5), closes_at: z.string().max(5), delivery_radius_km: z.number().min(0).max(100), settings: z.record(z.string(), z.any()),
  } })
  crud(app, { path: 'menu-categories', table: 'menu_categories', perm: 'menu', sort: 'sort, name', cols: { name: str, sort: z.number().int(), is_active: z.boolean() } })
  crud(app, { path: 'menu-items', table: 'menu_items', perm: 'menu', filters: ['category_id', 'is_available', 'station', 'veg'], search: ['name', 'sku'], sort: 'sort, name', cols: {
    category_id: uuid.nullish(), name: str, description: optStr, sku: optStr, price_paise: paise, cost_paise: paise, veg: z.boolean(), station: z.enum(STATIONS),
    prep_minutes: z.number().int().min(0).max(240), tax_rate: z.number().min(0).max(40), tags: z.array(z.string().max(30)).max(10), image_url: optStr, is_available: z.boolean(), sort: z.number().int(),
  } })
  crud(app, { path: 'tables', table: 'dining_tables', perm: 'floor', filters: ['outlet_id', 'status', 'section'], sort: 'name', cols: {
    outlet_id: uuid, name: str, seats: z.number().int().min(1).max(40), section: optStr, status: z.enum(['free', 'seated', 'eating', 'bill', 'cleaning', 'reserved']), x: z.number().int(), y: z.number().int(),
  }, select: '*, id' })
  crud(app, { path: 'reservations', table: 'reservations', perm: 'floor', filters: ['outlet_id', 'status'], search: ['customer_name', 'phone'], sort: 'at', cols: {
    outlet_id: uuid, table_id: uuid.nullish(), customer_name: str, phone: optStr, party: z.number().int().min(1).max(100), at: z.string().datetime({ offset: true }),
    status: z.enum(['booked', 'seated', 'completed', 'no_show', 'cancelled']), notes: optStr,
  } })

  // Whole menu in one call (POS, QR ordering, customer app)
  app.get('/api/menu', { preHandler: app.guard('menu:read') }, async (req) => {
    const outletId = (req.query as any).outlet_id as string | undefined
    const cats = await db.query('select id, name, sort from menu_categories where org_id = $1 and is_active order by sort, name', [req.user.org])
    const items = await db.query(
      `select i.*, coalesce(oi.price_override_paise, i.price_paise) as effective_price_paise, (i.is_available and coalesce(oi.is_available, true)) as sellable
         from menu_items i left join outlet_items oi on oi.item_id = i.id and oi.outlet_id = $2 where i.org_id = $1 order by i.sort, i.name`, [req.user.org, outletId ?? null])
    const mods = await db.query(
      `select g.id as group_id, g.item_id, g.name as group_name, g.required, g.multi, m.id, m.name, m.price_paise
         from modifier_groups g join modifiers m on m.group_id = g.id where g.org_id = $1 order by g.name, m.price_paise`, [req.user.org])
    return { categories: cats, items: items.map((i: any) => ({ ...i, modifier_groups: groupMods(mods.filter((m: any) => m.item_id === i.id)) })) }
  })

  app.put('/api/menu-items/:id/availability', { preHandler: app.guard('menu:write') }, async (req) => {
    const id = (req.params as any).id
    const b = z.object({ available: z.boolean(), outlet_id: uuid.optional() }).parse(req.body)
    if (b.outlet_id) {
      await db.query('insert into outlet_items (outlet_id, item_id, is_available) values ($1,$2,$3) on conflict (outlet_id, item_id) do update set is_available = excluded.is_available', [b.outlet_id, id, b.available])
    } else {
      const r = await db.one('update menu_items set is_available = $3, updated_at = now() where id = $1 and org_id = $2 returning id', [id, req.user.org, b.available])
      if (!r) throw notFound('Menu item')
    }
    await audit(db, req, b.available ? 'menu.available' : 'menu.86', 'menu_items', id, { outlet: b.outlet_id })
    return { ok: true }
  })

  // Price per outlet
  app.put('/api/menu-items/:id/outlet-price', { preHandler: app.guard('menu:write') }, async (req) => {
    const b = z.object({ outlet_id: uuid, price_paise: paise.nullable() }).parse(req.body)
    await db.query('insert into outlet_items (outlet_id, item_id, price_override_paise) values ($1,$2,$3) on conflict (outlet_id, item_id) do update set price_override_paise = excluded.price_override_paise', [b.outlet_id, (req.params as any).id, b.price_paise])
    return { ok: true }
  })

  // Recipe & plate cost
  app.get('/api/menu-items/:id/recipe', { preHandler: app.guard('menu:read') }, async (req) => {
    const id = (req.params as any).id
    const lines = await db.query('select r.ingredient_id, g.name, g.unit, r.qty, g.cost_paise, round(r.qty * g.cost_paise)::int as line_cost_paise from recipes r join ingredients g on g.id = r.ingredient_id where r.item_id = $1 and g.org_id = $2', [id, req.user.org])
    const cost = lines.reduce((a: number, l: any) => a + l.line_cost_paise, 0)
    const item = await db.one<any>('select price_paise from menu_items where id = $1 and org_id = $2', [id, req.user.org])
    if (!item) throw notFound('Menu item')
    return { lines, plate_cost_paise: cost, food_cost_pct: item.price_paise ? Math.round((cost / item.price_paise) * 1000) / 10 : 0 }
  })
  app.put('/api/menu-items/:id/recipe', { preHandler: app.guard('menu:write') }, async (req) => {
    const id = (req.params as any).id
    const b = z.object({ lines: z.array(z.object({ ingredient_id: uuid, qty: z.number().positive().max(100000) })).max(60) }).parse(req.body)
    if (!(await db.one('select 1 from menu_items where id = $1 and org_id = $2', [id, req.user.org]))) throw notFound('Menu item')
    const cost = await db.tx(async (q) => {
      await q.query('delete from recipes where item_id = $1', [id])
      for (const l of b.lines) await q.query('insert into recipes (item_id, ingredient_id, qty) select $1, id, $3 from ingredients where id = $2 and org_id = $4', [id, l.ingredient_id, l.qty, req.user.org])
      const c = await q.one<any>('select coalesce(round(sum(r.qty * g.cost_paise)),0)::int as c from recipes r join ingredients g on g.id = r.ingredient_id where r.item_id = $1', [id])
      await q.query('update menu_items set cost_paise = $2, updated_at = now() where id = $1', [id, c.c])
      return c.c
    })
    await audit(db, req, 'recipe.update', 'menu_items', id)
    return { ok: true, plate_cost_paise: cost }
  })

  // Modifiers (e.g. spice level, add-ons)
  app.put('/api/menu-items/:id/modifiers', { preHandler: app.guard('menu:write') }, async (req) => {
    const id = (req.params as any).id
    const b = z.object({ groups: z.array(z.object({ name: str, required: z.boolean().default(false), multi: z.boolean().default(false), options: z.array(z.object({ name: str, price_paise: paise.default(0) })).min(1).max(20) })).max(10) }).parse(req.body)
    if (!(await db.one('select 1 from menu_items where id = $1 and org_id = $2', [id, req.user.org]))) throw notFound('Menu item')
    await db.tx(async (q) => {
      await q.query('delete from modifier_groups where item_id = $1', [id])
      for (const g of b.groups) {
        const row = await q.one<any>('insert into modifier_groups (org_id, item_id, name, required, multi) values ($1,$2,$3,$4,$5) returning id', [req.user.org, id, g.name, g.required, g.multi])
        for (const o of g.options) await q.query('insert into modifiers (group_id, name, price_paise) values ($1,$2,$3)', [row.id, o.name, o.price_paise])
      }
    })
    return { ok: true }
  })

  // Table status quick-change for the floor plan
  app.post('/api/tables/:id/status', { preHandler: app.guard('floor:write') }, async (req) => {
    const b = z.object({ status: z.enum(['free', 'seated', 'eating', 'bill', 'cleaning', 'reserved']) }).parse(req.body)
    const r = await db.one('update dining_tables set status = $3 where id = $1 and org_id = $2 returning *', [(req.params as any).id, req.user.org, b.status])
    if (!r) throw notFound('Table')
    return r
  })
}

function groupMods(rows: any[]) {
  const m = new Map<string, any>()
  for (const r of rows) {
    if (!m.has(r.group_id)) m.set(r.group_id, { id: r.group_id, name: r.group_name, required: r.required, multi: r.multi, options: [] })
    m.get(r.group_id).options.push({ id: r.id, name: r.name, price_paise: r.price_paise })
  }
  return [...m.values()]
}
