import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { createHash, randomBytes } from 'node:crypto'
import { crud, optStr, str } from '../lib/crud.js'
import { notFound, unauthorized } from '../lib/errors.js'
import { audit } from '../lib/audit.js'
import { hub, type AppEvent } from '../lib/events.js'

export default async function (app: FastifyInstance) {
  const db = app.db

  /* ───── business settings ───── */
  app.get('/api/settings', { preHandler: app.authn }, async (req) => db.one('select id, name, slug, legal_name, gstin, fssai, phone, email, address, currency, timezone, settings from orgs where id = $1', [req.user.org]))
  app.patch('/api/settings', { preHandler: app.guard('settings:write') }, async (req) => {
    const b = z.object({
      name: str, legal_name: optStr, gstin: z.string().regex(/^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d]$/, 'Enter a valid GSTIN').nullish(), fssai: z.string().regex(/^\d{14}$/, 'FSSAI is 14 digits').nullish(),
      phone: optStr, email: z.string().email().nullish(), address: optStr, timezone: z.string().max(40),
      settings: z.object({ service_rate: z.number().min(0).max(20), packing_per_item_paise: z.number().int().min(0).max(100000), commission_pct: z.record(z.string(), z.number().min(0).max(60)) }).partial(),
    }).partial().strict().parse(req.body)
    const sets: string[] = []; const p: unknown[] = [req.user.org]
    for (const [k, v] of Object.entries(b)) { if (k === 'settings') { p.push(JSON.stringify(v)); sets.push(`settings = settings || $${p.length}::jsonb`) } else { p.push(v); sets.push(`${k} = $${p.length}`) } }
    if (!sets.length) return db.one('select * from orgs where id = $1', p)
    const o = await db.one(`update orgs set ${sets.join(', ')} where id = $1 returning id, name, slug, legal_name, gstin, fssai, phone, email, address, currency, timezone, settings`, p)
    await audit(db, req, 'settings.update', 'orgs', req.user.org, { fields: Object.keys(b) })
    return o
  })

  /* ───── customer-app theme (Theme Studio) ───── */
  crud(app, { path: 'themes', table: 'themes', perm: 'theme', filters: ['status'], search: ['name'], cols: {
    name: str, tokens: z.record(z.string(), z.string().regex(/^#[0-9a-fA-F]{6}$/)), sections: z.array(z.object({ id: z.string(), visible: z.boolean() })).max(40), banners: z.array(z.object({ title: z.string().max(80), subtitle: z.string().max(160).optional(), image: z.string().max(300).optional(), link: z.string().max(200).optional() })).max(12),
    active_from: z.string().datetime({ offset: true }).nullish(), active_to: z.string().datetime({ offset: true }).nullish(),
  } })
  app.post('/api/themes/:id/publish', { preHandler: app.guard('theme:write') }, async (req) => {
    const id = (req.params as any).id
    const t = await db.tx(async (q) => {
      const row = await q.one<any>('select * from themes where id = $1 and org_id = $2', [id, req.user.org])
      if (!row) throw notFound('Theme')
      // one live theme per schedule slot: a scheduled theme leaves the default alone
      if (!row.active_from) await q.query("update themes set status = 'archived' where org_id = $1 and status = 'published' and active_from is null and id <> $2", [req.user.org, id])
      return q.one('update themes set status = $2, published_at = now() where id = $1 returning *', [id, 'published'])
    })
    await audit(db, req, 'theme.publish', 'themes', id)
    return t
  })

  /* ───── API keys & webhooks ───── */
  app.get('/api/api-keys', { preHandler: app.guard('settings:read') }, async (req) => ({ data: await db.query('select id, name, prefix, scopes, last_used_at, revoked, created_at from api_keys where org_id = $1 order by created_at desc', [req.user.org]) }))
  app.post('/api/api-keys', { preHandler: app.guard('settings:write') }, async (req, reply) => {
    const b = z.object({ name: str, scopes: z.array(z.string().regex(/^[a-z]+:(read|write|\*)$/)).min(1).max(20) }).parse(req.body)
    const secret = `rms_${randomBytes(24).toString('base64url')}`
    const row = await db.one<any>('insert into api_keys (org_id, name, prefix, key_hash, scopes) values ($1,$2,$3,$4,$5) returning id, name, prefix, scopes, created_at', [req.user.org, b.name, secret.slice(0, 10), createHash('sha256').update(secret).digest('hex'), b.scopes])
    await audit(db, req, 'apikey.create', 'api_keys', row.id)
    reply.code(201); return { ...row, key: secret, note: 'Copy this key now. It will not be shown again.' }
  })
  app.delete('/api/api-keys/:id', { preHandler: app.guard('settings:write') }, async (req, reply) => {
    const r = await db.one('update api_keys set revoked = true where id = $1 and org_id = $2 returning id', [(req.params as any).id, req.user.org])
    if (!r) throw notFound('API key')
    await audit(db, req, 'apikey.revoke', 'api_keys', (r as any).id)
    reply.code(204).send()
  })
  app.get('/api/webhooks', { preHandler: app.guard('settings:read') }, async (req) => ({ data: await db.query('select id, url, events, active, created_at from webhooks where org_id = $1 order by created_at desc', [req.user.org]) }))
  app.post('/api/webhooks', { preHandler: app.guard('settings:write') }, async (req, reply) => {
    const b = z.object({ url: z.string().url().refine((u) => u.startsWith('https://') || u.startsWith('http://localhost'), 'Use an https URL'), events: z.array(z.string()).max(30).default([]) }).parse(req.body)
    const secret = `whsec_${randomBytes(20).toString('base64url')}`
    const row = await db.one<any>('insert into webhooks (org_id, url, events, secret) values ($1,$2,$3,$4) returning id, url, events, active', [req.user.org, b.url, b.events, secret])
    reply.code(201); return { ...row, secret, note: 'Use this secret to verify the x-signature header (HMAC-SHA256).' }
  })
  app.delete('/api/webhooks/:id', { preHandler: app.guard('settings:write') }, async (req, reply) => {
    const r = await db.one('delete from webhooks where id = $1 and org_id = $2 returning id', [(req.params as any).id, req.user.org])
    if (!r) throw notFound('Webhook')
    reply.code(204).send()
  })

  /* ───── audit trail ───── */
  app.get('/api/audit', { preHandler: app.guard('settings:read') }, async (req) => {
    const q = z.object({ action: z.string().optional(), user_id: z.string().uuid().optional(), limit: z.coerce.number().int().min(1).max(500).default(100) }).parse(req.query)
    const rows = await db.query(`select a.id, a.action, a.entity, a.entity_id, a.meta, a.ip, a.created_at, u.name as user_name from audit_log a left join users u on u.id = a.user_id where a.org_id = $1 and ($2::text is null or a.action like $2 || '%') and ($3::uuid is null or a.user_id = $3) order by a.id desc limit $4`, [req.user.org, q.action ?? null, q.user_id ?? null, q.limit])
    return { data: rows }
  })

  /* ───── live events (Server-Sent Events) ─────
     1) POST /api/events/ticket  (normal auth)  -> a 60-second, stream-only ticket
     2) GET  /api/events?ticket=...             -> the live stream
     A ticket keeps real tokens out of URLs and logs, and is stateless, so any server instance accepts it. */
  app.post('/api/events/ticket', { preHandler: app.authn }, async (req) => ({ ticket: app.jwt.sign({ sub: req.user.sub, org: req.user.org, role: req.user.role, outlets: req.user.outlets, purpose: 'stream' } as any, { expiresIn: '60s' }), expires_in: 60 }))
  app.get('/api/events', { config: { rateLimit: { max: 30, timeWindow: '1 minute' } } }, async (req, reply) => {
    const q = req.query as { ticket?: string; outlet_id?: string }
    let who: any
    try { who = app.jwt.verify(String(q.ticket)); if (who.purpose !== 'stream') throw new Error('not a stream ticket') } catch (e) { req.log.warn({ e: String(e) }, 'bad stream ticket'); throw unauthorized('Stream ticket is invalid or expired') }
    reply.hijack()
    const res = reply.raw
    res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache, no-transform', connection: 'keep-alive', 'x-accel-buffering': 'no', 'access-control-allow-origin': String(req.headers.origin ?? '*'), 'access-control-allow-credentials': 'true' })
    res.write('retry: 2000\n\n: connected\n\n')
    const on = (e: AppEvent) => {
      if (e.org !== who.org || (q.outlet_id && e.outlet && e.outlet !== q.outlet_id)) return
      res.write(`id: ${Date.now()}\ndata: ${JSON.stringify({ type: e.type, outlet: e.outlet, at: e.at, data: e.data })}\n\n`)
    }
    hub.on('event', on)
    const ping = setInterval(() => res.write(': ping\n\n'), 20_000)
    req.raw.on('close', () => { hub.off('event', on); clearInterval(ping) })
  })
}
