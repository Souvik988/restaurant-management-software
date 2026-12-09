/* Read-only endpoints for the customer app and website. No login; rate limited; business chosen by slug. */
import type { FastifyInstance } from 'fastify'
import { notFound } from '../lib/errors.js'
import { haversineKm } from './delivery.js'

export default async function (app: FastifyInstance) {
  const db = app.db
  const cfg = { config: { rateLimit: { max: 120, timeWindow: '1 minute' } } }
  const org = async (slug: string) => { const o = await db.one<any>('select id, name, slug, currency from orgs where slug = $1', [slug]); if (!o) throw notFound('Restaurant'); return o }

  app.get('/api/public/:org/menu', cfg, async (req, reply) => {
    const o = await org((req.params as any).org)
    const outletId = (req.query as any).outlet_id as string | undefined
    const cats = await db.query('select id, name from menu_categories where org_id = $1 and is_active order by sort, name', [o.id])
    const items = await db.query(`select i.id, i.category_id, i.name, i.description, i.veg, i.tags, i.image_url, i.prep_minutes, coalesce(oi.price_override_paise, i.price_paise) as price_paise, (i.is_available and coalesce(oi.is_available,true)) as available
        from menu_items i left join outlet_items oi on oi.item_id = i.id and oi.outlet_id = $2 where i.org_id = $1 order by i.sort, i.name`, [o.id, outletId ?? null])
    reply.header('cache-control', 'public, max-age=30'); return { restaurant: o.name, categories: cats, items }
  })

  app.get('/api/public/:org/outlets', cfg, async (req) => {
    const o = await org((req.params as any).org)
    return { data: await db.query('select id, name, city, address, phone, lat, lng, opens_at, closes_at, delivery_radius_km::float as delivery_radius_km from outlets where org_id = $1 and is_active order by name', [o.id]) }
  })

  // Nearest outlet that delivers to a point
  app.get('/api/public/:org/nearest', cfg, async (req) => {
    const o = await org((req.params as any).org)
    const q = req.query as { lat?: string; lng?: string }
    const lat = Number(q.lat), lng = Number(q.lng)
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return { outlet: null }
    const outlets = await db.query<any>('select id, name, lat, lng, delivery_radius_km::float as r from outlets where org_id = $1 and is_active and lat is not null', [o.id])
    const ranked = outlets.map((x) => ({ ...x, km: haversineKm({ lat: x.lat, lng: x.lng }, { lat, lng }) })).sort((a, b) => a.km - b.km)
    const best = ranked[0]
    return { outlet: best && best.km <= best.r ? { id: best.id, name: best.name, distance_km: Math.round(best.km * 10) / 10 } : null }
  })

  // The theme the customer app should wear right now (a scheduled festival theme wins over the default)
  app.get('/api/public/:org/theme', cfg, async (req, reply) => {
    const o = await org((req.params as any).org)
    const t = await db.one<any>(`select id, name, tokens, sections, banners, active_from, active_to from themes where org_id = $1 and status = 'published'
        order by (active_from is not null and now() between active_from and coalesce(active_to, now() + interval '100 years')) desc, published_at desc limit 1`, [o.id])
    const live = t && (!t.active_from || (new Date(t.active_from) <= new Date() && (!t.active_to || new Date(t.active_to) >= new Date())))
    reply.header('cache-control', 'public, max-age=60'); return { theme: live ? t : null }
  })
}
