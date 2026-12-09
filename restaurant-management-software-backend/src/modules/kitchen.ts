import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { conflict, notFound } from '../lib/errors.js'
import { emit } from '../lib/events.js'

const next: Record<string, string[]> = { new: ['cooking', 'cancelled'], cooking: ['ready', 'cancelled'], ready: ['served'], served: [], cancelled: [] }

export default async function (app: FastifyInstance) {
  const db = app.db

  // The Pass / kitchen display: every live KOT with its dishes and age
  app.get('/api/kots', { preHandler: app.guard('kitchen:read') }, async (req) => {
    const q = req.query as Record<string, string>
    const where = ['k.org_id = $1', "k.status in ('new','cooking','ready')"]; const p: unknown[] = [req.user.org]
    if (q.outlet_id) { p.push(q.outlet_id); where.push(`k.outlet_id = $${p.length}`) }
    if (q.station) { p.push(q.station); where.push(`k.station = $${p.length}`) }
    const rows = await db.query<any>(
      `select k.*, o.number as order_number, o.channel, o.type, o.notes as order_notes, t.name as table_name, o.guests,
              extract(epoch from (now() - k.created_at))::int as age_seconds
         from kots k join orders o on o.id = k.order_id left join dining_tables t on t.id = o.table_id
        where ${where.join(' and ')} order by k.created_at`, p)
    if (!rows.length) return { data: [] }
    const items = await db.query<any>('select id, kot_id, item_id, name, qty, note, modifiers, done, voided from order_items where kot_id = any($1::uuid[]) order by created_at', [rows.map((r) => r.id)])
    return { data: rows.map((r) => ({ ...r, items: items.filter((i) => i.kot_id === r.id) })) }
  })

  app.post('/api/kots/:id/status', { preHandler: app.guard('kitchen:write') }, async (req) => {
    const id = (req.params as any).id
    const b = z.object({ status: z.enum(['cooking', 'ready', 'served', 'cancelled']) }).parse(req.body)
    const k = await db.one<any>('select * from kots where id = $1 and org_id = $2', [id, req.user.org])
    if (!k) throw notFound('KOT')
    if (!next[k.status].includes(b.status)) throw conflict(`A ${k.status} ticket cannot go to ${b.status}`)
    await db.tx(async (q) => {
      await q.query(`update kots set status = $2, fired_at = case when $2 = 'cooking' then now() else fired_at end, ready_at = case when $2 = 'ready' then now() else ready_at end, served_at = case when $2 = 'served' then now() else served_at end where id = $1`, [id, b.status])
      if (b.status === 'ready') await q.query('update order_items set done = true where kot_id = $1', [id])
      // roll the order forward when every ticket is ready / served
      const o = await q.one<any>('select id, status, type from orders where id = $1', [k.order_id])
      const open = await q.one<any>("select count(*) filter (where status in ('new','cooking'))::int as cooking, count(*) filter (where status = 'ready')::int as ready from kots where order_id = $1 and status <> 'cancelled'", [k.order_id])
      if (['preparing', 'accepted', 'open'].includes(o.status) && open.cooking === 0 && open.ready > 0) await q.query("update orders set status = 'ready', updated_at = now() where id = $1", [k.order_id])
    })
    const out = await db.one<any>('select * from kots where id = $1', [id])
    emit(req.user.org, 'kot.updated', { id, status: b.status, order_id: k.order_id, station: k.station }, k.outlet_id)
    return out
  })

  // Fire-all for a table/order, "86" a dish across every outlet in one call
  app.post('/api/kitchen/86', { preHandler: app.guard('kitchen:write') }, async (req) => {
    const b = z.object({ item_id: z.string().uuid(), sold_out: z.boolean(), outlet_id: z.string().uuid().optional() }).parse(req.body)
    if (b.outlet_id) await db.query('insert into outlet_items (outlet_id, item_id, is_available) values ($1,$2,$3) on conflict (outlet_id, item_id) do update set is_available = excluded.is_available', [b.outlet_id, b.item_id, !b.sold_out])
    else await db.query('update menu_items set is_available = $3 where id = $1 and org_id = $2', [b.item_id, req.user.org, !b.sold_out])
    emit(req.user.org, 'menu.availability', b, b.outlet_id)
    return { ok: true }
  })

  // Speed of service by station for the last N days
  app.get('/api/kitchen/speed', { preHandler: app.guard('kitchen:read') }, async (req) => {
    const days = Math.min(Number((req.query as any).days) || 7, 90)
    const rows = await db.query<any>(
      `select station, count(*)::int as tickets, round(avg(extract(epoch from (ready_at - created_at)) / 60)::numeric, 1)::float as avg_minutes,
              round((percentile_cont(0.9) within group (order by extract(epoch from (ready_at - created_at)) / 60))::numeric, 1)::float as p90_minutes,
              count(*) filter (where extract(epoch from (ready_at - created_at)) > 1080)::int as late
         from kots where org_id = $1 and ready_at is not null and created_at > now() - ($2 || ' days')::interval group by station order by avg_minutes desc`, [req.user.org, String(days)])
    return { days, data: rows }
  })
}
