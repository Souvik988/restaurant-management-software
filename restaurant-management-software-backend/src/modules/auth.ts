import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import bcrypt from 'bcryptjs'
import { createHash, randomBytes } from 'node:crypto'
import { config } from '../config.js'
import { badRequest, unauthorized } from '../lib/errors.js'
import { roles } from '../lib/permissions.js'
import { audit } from '../lib/audit.js'

const sha = (s: string) => createHash('sha256').update(s).digest('hex')
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40)

export default async function (app: FastifyInstance) {
  const db = app.db

  async function issue(u: { id: string; org_id: string; role: any; outlet_ids: string[] }) {
    const access = app.jwt.sign({ sub: u.id, org: u.org_id, role: u.role, outlets: u.outlet_ids })
    const refresh = randomBytes(40).toString('base64url')
    await db.query('insert into refresh_tokens (user_id, token_hash, expires_at) values ($1,$2, now() + ($3 || \' days\')::interval)', [u.id, sha(refresh), String(config.REFRESH_TOKEN_DAYS)])
    return { access_token: access, refresh_token: refresh, token_type: 'Bearer' as const }
  }
  const publicUser = (u: any) => ({ id: u.id, name: u.name, email: u.email, role: u.role, outlet_ids: u.outlet_ids, org_id: u.org_id })

  const strict = { config: { rateLimit: { max: 10, timeWindow: '1 minute' } } }

  app.post('/api/auth/login', strict, async (req) => {
    const b = z.object({ email: z.string().email(), password: z.string().min(1), org: z.string().optional() }).parse(req.body)
    const rows = await db.query<any>('select u.*, o.slug from users u join orgs o on o.id = u.org_id where lower(u.email) = lower($1) and u.is_active and ($2::text is null or o.slug = $2)', [b.email, b.org ?? null])
    if (rows.length > 1) throw badRequest('This email is used by more than one business. Add your business code (org).')
    const u = rows[0]
    // constant-ish time: always run a compare
    const ok = await bcrypt.compare(b.password, u?.password_hash ?? '$2a$10$invalidinvalidinvalidinvalidinvalidinvalidinvalidinvalidinv')
    if (!u || !ok) throw unauthorized('Wrong email or password')
    await db.query('update users set last_login_at = now() where id = $1', [u.id])
    req.user = { sub: u.id, org: u.org_id, role: u.role, outlets: u.outlet_ids }
    await audit(db, req, 'auth.login', 'users', u.id)
    return { ...(await issue(u)), user: publicUser(u), org: { id: u.org_id, slug: u.slug } }
  })

  // Fast POS switch-user with a 4–6 digit PIN
  app.post('/api/auth/pin', strict, async (req) => {
    const b = z.object({ org: z.string(), user_id: z.string().uuid(), pin: z.string().regex(/^\d{4,6}$/) }).parse(req.body)
    const u = await db.one<any>('select u.* from users u join orgs o on o.id = u.org_id where u.id = $1 and o.slug = $2 and u.is_active and u.pin_hash is not null', [b.user_id, b.org])
    if (!u || !(await bcrypt.compare(b.pin, u.pin_hash))) throw unauthorized('Wrong PIN')
    return { ...(await issue(u)), user: publicUser(u) }
  })

  app.post('/api/auth/refresh', strict, async (req) => {
    const { refresh_token } = z.object({ refresh_token: z.string().min(20) }).parse(req.body)
    const t = await db.one<any>('select * from refresh_tokens where token_hash = $1 and not revoked and expires_at > now()', [sha(refresh_token)])
    if (!t) throw unauthorized('Session expired. Please sign in again.')
    await db.query('update refresh_tokens set revoked = true where id = $1', [t.id]) // rotate
    const u = await db.one<any>('select * from users where id = $1 and is_active', [t.user_id])
    if (!u) throw unauthorized()
    return { ...(await issue(u)), user: publicUser(u) }
  })

  app.post('/api/auth/logout', async (req, reply) => {
    const { refresh_token } = z.object({ refresh_token: z.string().optional() }).parse(req.body ?? {})
    if (refresh_token) await db.query('update refresh_tokens set revoked = true where token_hash = $1', [sha(refresh_token)])
    reply.code(204).send()
  })

  app.get('/api/auth/me', { preHandler: app.authn }, async (req) => {
    const u = await db.one<any>('select u.*, o.name as org_name, o.slug from users u join orgs o on o.id = u.org_id where u.id = $1', [req.user.sub])
    if (!u) throw unauthorized()
    return { ...publicUser(u), org: { id: u.org_id, name: u.org_name, slug: u.slug } }
  })

  app.post('/api/auth/change-password', { preHandler: app.authn }, async (req, reply) => {
    const b = z.object({ current: z.string(), next: z.string().min(10).max(100) }).parse(req.body)
    const u = await db.one<any>('select * from users where id = $1', [req.user.sub])
    if (!u || !(await bcrypt.compare(b.current, u.password_hash))) throw unauthorized('Current password is wrong')
    await db.query('update users set password_hash = $2 where id = $1', [u.id, await bcrypt.hash(b.next, 11)])
    await db.query('update refresh_tokens set revoked = true where user_id = $1', [u.id])
    await audit(db, req, 'auth.password_changed', 'users', u.id)
    reply.code(204).send()
  })

  // Onboard a new client business. Disabled unless ALLOW_SIGNUP=1 (or in development).
  app.post('/api/auth/register', strict, async (req, reply) => {
    if (process.env.ALLOW_SIGNUP !== '1' && config.NODE_ENV === 'production') throw unauthorized('Sign-up is disabled')
    const b = z.object({ business: z.string().min(2).max(80), name: z.string().min(2).max(80), email: z.string().email(), password: z.string().min(10).max(100) }).parse(req.body)
    let slug = slugify(b.business) || 'business'
    if (await db.one('select 1 from orgs where slug = $1', [slug])) slug = `${slug}-${randomBytes(2).toString('hex')}`
    const out = await db.tx(async (q) => {
      const org = await q.one<any>('insert into orgs (name, slug) values ($1,$2) returning *', [b.business, slug])
      const u = await q.one<any>("insert into users (org_id, name, email, password_hash, role) values ($1,$2,$3,$4,'owner') returning *", [org.id, b.name, b.email, await bcrypt.hash(b.password, 11)])
      return { org, u }
    })
    reply.code(201); return { ...(await issue(out.u)), user: publicUser(out.u), org: { id: out.org.id, slug } }
  })

  app.get('/api/auth/roles', { preHandler: app.authn }, async () => ({ roles }))
}
