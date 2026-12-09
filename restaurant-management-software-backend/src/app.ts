import Fastify, { type FastifyInstance, type FastifyRequest, type preHandlerHookHandler } from 'fastify'
import cors from '@fastify/cors'
import helmet from '@fastify/helmet'
import rateLimit from '@fastify/rate-limit'
import jwt from '@fastify/jwt'
import { ZodError } from 'zod'
import { createHash } from 'node:crypto'
import { config } from './config.js'
import type { Db } from './db/index.js'
import { HttpError, forbidden, unauthorized } from './lib/errors.js'
import { can, type Role } from './lib/permissions.js'
import { attachBus, startWebhookDispatcher } from './lib/events.js'
import authRoutes from './modules/auth.js'
import catalogRoutes from './modules/catalog.js'
import orderRoutes from './modules/orders.js'
import kitchenRoutes from './modules/kitchen.js'
import customerRoutes from './modules/customers.js'
import deliveryRoutes from './modules/delivery.js'
import inventoryRoutes from './modules/inventory.js'
import financeRoutes from './modules/finance.js'
import teamRoutes from './modules/team.js'
import insightRoutes from './modules/insights.js'
import platformRoutes from './modules/platform.js'
import mapsRoutes from './modules/maps.js'
import publicRoutes from './modules/public.js'

export type Principal = { sub: string; org: string; role: Role | 'api'; outlets: string[]; scopes?: string[] }
declare module '@fastify/jwt' { interface FastifyJWT { payload: Principal; user: Principal } }
declare module 'fastify' {
  interface FastifyInstance { db: Db; guard: (perm: string) => preHandlerHookHandler; authn: preHandlerHookHandler }
}

export async function buildApp(db: Db): Promise<FastifyInstance> {
  const app = Fastify({
    logger: config.NODE_ENV === 'test' ? false : config.NODE_ENV === 'production' ? { level: 'info', redact: ['req.headers.authorization', 'req.headers["x-api-key"]'] } : { level: 'info', transport: { target: 'pino-pretty', options: { translateTime: 'HH:MM:ss', ignore: 'pid,hostname' } } },
    trustProxy: true, bodyLimit: 1_000_000, genReqId: () => Math.random().toString(36).slice(2, 10),
  })
  app.decorate('db', db)

  await app.register(helmet, { contentSecurityPolicy: false, crossOriginResourcePolicy: { policy: 'cross-origin' } })
  await app.register(cors, { origin: config.CORS_ORIGINS.split(',').map((s) => s.trim()), credentials: true, methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'] })
  await app.register(rateLimit, { global: true, max: 600, timeWindow: '1 minute' })
  await app.register(jwt, { secret: config.JWT_SECRET, sign: { expiresIn: config.ACCESS_TOKEN_TTL }, verify: { extractToken: (req: FastifyRequest) => req.headers.authorization?.replace(/^Bearer /i, '') } })

  // Authentication: Bearer JWT, or x-api-key for integrations.
  const authn: preHandlerHookHandler = async (req) => {
    const key = req.headers['x-api-key']
    if (typeof key === 'string') {
      const row = await db.one<{ id: string; org_id: string; scopes: string[] }>('select id, org_id, scopes from api_keys where key_hash = $1 and not revoked', [createHash('sha256').update(key).digest('hex')])
      if (!row) throw unauthorized('Invalid API key')
      db.query('update api_keys set last_used_at = now() where id = $1', [row.id]).catch(() => {})
      req.user = { sub: `api:${row.id}`, org: row.org_id, role: 'api', outlets: [], scopes: row.scopes }
      return
    }
    try { await req.jwtVerify() } catch { throw unauthorized() }
  }
  app.decorate('authn', authn)
  app.decorate('guard', (perm: string): preHandlerHookHandler => async (req, reply) => {
    await authn.call(app, req, reply, () => {})
    if (!can(req.user.role, perm, req.user.scopes)) throw forbidden(`Your role (${req.user.role}) cannot ${perm.replace(':', ' ')}`)
  })

  app.setErrorHandler((err: any, req, reply) => {
    if (err instanceof ZodError) return reply.code(400).send({ error: 'validation_error', message: 'Some fields are invalid', details: err.issues.map((i) => ({ path: i.path.join('.'), message: i.message })) })
    if (err instanceof HttpError) return reply.code(err.status).send({ error: err.code, message: err.message, details: err.details })
    if (err.validation) return reply.code(400).send({ error: 'validation_error', message: err.message })
    if (err.statusCode && err.statusCode < 500) return reply.code(err.statusCode).send({ error: err.code ?? 'error', message: err.message })
    // Postgres constraint violations → friendly 4xx
    if (err.code === '23505') return reply.code(409).send({ error: 'duplicate', message: 'That already exists' })
    if (err.code === '23503') return reply.code(409).send({ error: 'in_use', message: 'This record is linked to other data' })
    if (typeof err.code === 'string' && err.code.startsWith('22')) return reply.code(400).send({ error: 'invalid_value', message: 'A value is in the wrong format' })
    if (err.code === '23514' || err.code === '22P02' || err.code === '23502') return reply.code(400).send({ error: 'invalid_value', message: 'A value is missing or not allowed' })
    req.log.error(err)
    return reply.code(500).send({ error: 'internal_error', message: 'Something went wrong. Please try again.', requestId: req.id })
  })
  app.setNotFoundHandler((_req, reply) => reply.code(404).send({ error: 'not_found', message: 'No such endpoint' }))

  app.get('/health', async () => ({ ok: true, time: new Date().toISOString() }))
  app.get('/ready', async (_req, reply) => { try { await db.query('select 1'); return { ok: true } } catch { return reply.code(503).send({ ok: false }) } })

  for (const r of [authRoutes, catalogRoutes, orderRoutes, kitchenRoutes, customerRoutes, deliveryRoutes, inventoryRoutes, financeRoutes, teamRoutes, insightRoutes, platformRoutes, mapsRoutes, publicRoutes]) await app.register(r)
  if (process.env.NODE_ENV !== 'test') await attachBus(db)
  startWebhookDispatcher(db, app.log)
  return app
}
