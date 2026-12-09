import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { crud, optStr, paise, str, uuid } from '../lib/crud.js'
import { badRequest, conflict, notFound } from '../lib/errors.js'
import { walletTx } from '../lib/orders.js'
import { emit } from '../lib/events.js'
import { audit } from '../lib/audit.js'

export const haversineKm = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) => {
  const R = 6371, rad = (d: number) => (d * Math.PI) / 180
  const dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng)
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(x))
}

export default async function (app: FastifyInstance) {
  const db = app.db

  crud(app, { path: 'riders', table: 'riders', perm: 'delivery', filters: ['status', 'outlet_id'], search: ['name', 'phone'], sort: 'name', cols: {
    outlet_id: uuid.nullish(), name: str, phone: z.string().regex(/^\+?\d{8,15}$/), vehicle: z.string().max(20), status: z.enum(['offline', 'available', 'busy', 'pending_approval']),
  } })
  crud(app, { path: 'zones', table: 'zones', perm: 'delivery', filters: ['outlet_id', 'is_active'], search: ['name'], sort: 'name', cols: {
    outlet_id: uuid, name: str, pincodes: z.array(z.string().regex(/^\d{6}$/)).max(200), radius_km: z.number().min(0).max(100).nullish(), polygon: z.any().nullish(),
    fee_paise: paise, min_order_paise: paise, eta_min: z.number().int().min(5).max(240), is_active: z.boolean(),
  } })

  // Can we deliver here? Fee, minimum order and ETA for the customer's pincode or location.
  app.post('/api/delivery/quote', { preHandler: app.guard('orders:read') }, async (req) => {
    const b = z.object({ outlet_id: uuid, pincode: z.string().regex(/^\d{6}$/).optional(), lat: z.number().optional(), lng: z.number().optional() }).parse(req.body)
    const o = await db.one<any>('select id, lat, lng, delivery_radius_km::float as r from outlets where id = $1 and org_id = $2', [b.outlet_id, req.user.org])
    if (!o) throw notFound('Outlet')
    const zones = await db.query<any>('select * from zones where outlet_id = $1 and is_active', [b.outlet_id])
    let distance: number | null = null
    if (b.lat != null && b.lng != null && o.lat != null && o.lng != null) distance = Math.round(haversineKm({ lat: o.lat, lng: o.lng }, { lat: b.lat, lng: b.lng }) * 10) / 10
    const zone = zones.find((z) => b.pincode && z.pincodes.includes(b.pincode)) ?? (distance != null ? zones.filter((z) => z.radius_km != null && distance! <= Number(z.radius_km)).sort((a, c) => Number(a.radius_km) - Number(c.radius_km))[0] : undefined)
    if (!zone) return { deliverable: false, distance_km: distance, message: 'Sorry, we do not deliver here yet' }
    return { deliverable: true, zone: zone.name, fee_paise: zone.fee_paise, min_order_paise: zone.min_order_paise, eta_min: zone.eta_min, distance_km: distance }
  })

  /* ───── deliveries ───── */
  app.get('/api/deliveries', { preHandler: app.guard('delivery:read') }, async (req) => {
    const q = req.query as Record<string, string>
    const where = ['d.org_id = $1']; const p: unknown[] = [req.user.org]
    if (q.status) { p.push(q.status); where.push(`d.status = $${p.length}`) }
    if (q.rider_id) { p.push(q.rider_id); where.push(`d.rider_id = $${p.length}`) }
    if (q.active === '1') where.push("d.status in ('unassigned','assigned','picked_up')")
    const rows = await db.query(`select d.*, o.number as order_number, o.total_paise, o.status as order_status, o.delivery_address, r.name as rider_name, c.name as customer_name
      from deliveries d join orders o on o.id = d.order_id left join riders r on r.id = d.rider_id left join customers c on c.id = o.customer_id
      where ${where.join(' and ')} order by d.assigned_at desc nulls first limit 200`, p)
    return { data: rows }
  })
  app.post('/api/deliveries/:id/assign', { preHandler: app.guard('delivery:write') }, async (req) => {
    const id = (req.params as any).id
    const b = z.object({ rider_id: uuid, eta_minutes: z.number().int().min(5).max(120).default(30) }).parse(req.body)
    const d = await db.tx(async (q) => {
      const r = await q.one<any>('select * from riders where id = $1 and org_id = $2', [b.rider_id, req.user.org])
      if (!r) throw notFound('Rider')
      if (r.status === 'pending_approval' || r.status === 'offline') throw conflict('This rider is not available')
      const d = await q.one<any>("update deliveries set rider_id = $3, status = 'assigned', assigned_at = now(), eta_at = now() + ($4 || ' minutes')::interval where id = $1 and org_id = $2 and status in ('unassigned','assigned') returning *", [id, req.user.org, b.rider_id, String(b.eta_minutes)])
      if (!d) throw conflict('This delivery cannot be assigned now')
      await q.query("update riders set status = 'busy' where id = $1", [b.rider_id])
      return d
    })
    emit(req.user.org, 'delivery.assigned', d)
    return d
  })
  app.post('/api/deliveries/:id/status', { preHandler: app.guard('delivery:write') }, async (req) => {
    const id = (req.params as any).id
    const b = z.object({ status: z.enum(['picked_up', 'delivered', 'failed']), cod_collected_paise: paise.optional() }).parse(req.body)
    const d = await db.tx(async (q) => {
      const cur = await q.one<any>('select * from deliveries where id = $1 and org_id = $2', [id, req.user.org])
      if (!cur) throw notFound('Delivery')
      const okFrom: Record<string, string[]> = { picked_up: ['assigned'], delivered: ['picked_up'], failed: ['assigned', 'picked_up'] }
      if (!okFrom[b.status].includes(cur.status)) throw conflict(`A ${cur.status.replace('_', ' ')} delivery cannot be marked ${b.status.replace('_', ' ')}`)
      const d = await q.one<any>(`update deliveries set status = $2, picked_at = case when $2 = 'picked_up' then now() else picked_at end, delivered_at = case when $2 = 'delivered' then now() else delivered_at end, cod_paise = coalesce($3, cod_paise) where id = $1 returning *`, [id, b.status, b.cod_collected_paise ?? null])
      if (b.status === 'picked_up') await q.query("update orders set status = 'out_for_delivery', updated_at = now() where id = $1", [cur.order_id])
      if (b.status === 'delivered') {
        await q.query("update orders set status = 'completed', closed_at = now(), updated_at = now(), paid_paise = case when paid_paise = 0 then total_paise else paid_paise end where id = $1", [cur.order_id])
        if (b.cod_collected_paise) await q.query("insert into payments (org_id, order_id, method, amount_paise, reference) values ($1,$2,'cash',$3,'COD')", [req.user.org, cur.order_id, b.cod_collected_paise])
      }
      if (cur.rider_id) await q.query('update riders set status = $2, cash_held_paise = cash_held_paise + $3 where id = $1', [cur.rider_id, 'available', b.status === 'delivered' ? (b.cod_collected_paise ?? 0) : 0])
      return d
    })
    emit(req.user.org, 'delivery.updated', d)
    return d
  })
  app.post('/api/riders/:id/settle-cash', { preHandler: app.guard('delivery:write') }, async (req) => {
    const r = await db.one<any>('update riders set cash_held_paise = 0 where id = $1 and org_id = $2 returning *', [(req.params as any).id, req.user.org])
    if (!r) throw notFound('Rider')
    await audit(db, req, 'rider.cash_settled', 'riders', r.id)
    return r
  })

  /* ───── refunds ───── */
  app.get('/api/refunds', { preHandler: app.guard('orders:read') }, async (req) => {
    const status = (req.query as any).status as string | undefined
    const rows = await db.query(`select f.*, o.number as order_number, o.channel, c.name as customer_name from refunds f join orders o on o.id = f.order_id left join customers c on c.id = o.customer_id where f.org_id = $1 ${status ? 'and f.status = $2' : ''} order by f.created_at desc limit 200`, status ? [req.user.org, status] : [req.user.org])
    return { data: rows }
  })
  app.post('/api/orders/:id/refunds', { preHandler: app.guard('orders:write') }, async (req, reply) => {
    const id = (req.params as any).id
    const b = z.object({ amount_paise: z.number().int().positive(), reason: z.string().min(3).max(300), to_wallet: z.boolean().default(false) }).parse(req.body)
    const o = await db.one<any>('select total_paise, paid_paise from orders where id = $1 and org_id = $2', [id, req.user.org])
    if (!o) throw notFound('Order')
    const already = (await db.one<any>("select coalesce(sum(amount_paise),0)::int as s from refunds where order_id = $1 and status <> 'rejected'", [id]))!.s
    if (b.amount_paise + already > o.paid_paise) throw badRequest('Refund is more than what the guest paid')
    const r = await db.one('insert into refunds (org_id, order_id, amount_paise, reason, to_wallet) values ($1,$2,$3,$4,$5) returning *', [req.user.org, id, b.amount_paise, b.reason, b.to_wallet])
    emit(req.user.org, 'refund.requested', r)
    reply.code(201); return r
  })
  app.post('/api/refunds/:id/decision', { preHandler: app.guard('finance:write') }, async (req) => {
    const id = (req.params as any).id
    const b = z.object({ approve: z.boolean(), note: z.string().max(300).optional(), to_wallet: z.boolean().optional() }).parse(req.body)
    const out = await db.tx(async (q) => {
      const f = await q.one<any>("select * from refunds where id = $1 and org_id = $2 and status = 'pending' for update", [id, req.user.org])
      if (!f) throw conflict('This refund is already decided or does not exist')
      const toWallet = b.to_wallet ?? f.to_wallet
      await q.query('update refunds set status = $2, decided_by = $3, decided_at = now(), note = $4, to_wallet = $5 where id = $1', [id, b.approve ? 'approved' : 'rejected', req.user.sub, b.note ?? null, toWallet])
      if (b.approve) {
        const o = await q.one<any>('select customer_id, number from orders where id = $1', [f.order_id])
        if (toWallet) { if (!o.customer_id) throw badRequest('Attach a customer to refund to wallet'); await walletTx(q, req.user.org, o.customer_id, f.amount_paise, 'refund', `Refund for order #${o.number}`, f.id, req.user.sub) }
        await q.query("update payments set status = 'refunded' where id = (select id from payments where order_id = $1 order by created_at desc limit 1) and $2 >= amount_paise", [f.order_id, f.amount_paise])
      }
      return q.one('select * from refunds where id = $1', [id])
    })
    await audit(db, req, b.approve ? 'refund.approve' : 'refund.reject', 'refunds', id, { note: b.note })
    return out
  })

  // Aggregated online-channel board for the Online hub
  app.get('/api/online/summary', { preHandler: app.guard('online:read') }, async (req) => {
    const rows = await db.query<any>(
      `select channel, count(*)::int as orders, coalesce(sum(total_paise),0)::bigint as revenue_paise,
              count(*) filter (where status = 'cancelled')::int as cancelled
         from orders where org_id = $1 and channel in ('app','website','swiggy','zomato','ondc','magicpin') and created_at > now() - interval '30 days' group by channel order by revenue_paise desc`, [req.user.org])
    const pending = await db.one<any>("select count(*)::int as n from orders where org_id = $1 and status = 'placed'", [req.user.org])
    return { pending_accept: pending.n, channels: rows }
  })
}
