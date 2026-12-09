import type { FastifyInstance } from 'fastify'
import { z, type ZodTypeAny } from 'zod'
import { badRequest, notFound } from './errors.js'
import { audit } from './audit.js'

type Col = { type: ZodTypeAny; readonly?: boolean }
export type Resource = {
  path: string                       // e.g. 'vendors'
  table: string
  perm: string                       // resource name used for permissions, e.g. 'inventory'
  cols: Record<string, ZodTypeAny>   // writable columns
  filters?: string[]                 // columns usable as ?col=value filters
  search?: string[]                  // columns searched by ?q=
  sort?: string                      // default order by
  select?: string                    // custom select list
  orgScoped?: boolean                // default true
}

export const str = z.string().trim().min(1).max(500)
export const optStr = z.string().trim().max(2000).nullish()
export const paise = z.number().int().min(0).max(1_000_000_000)
export const uuid = z.string().uuid()

/** Registers list / get / create / patch / delete for a table, scoped to the caller's organisation. */
export function crud(app: FastifyInstance, r: Resource) {
  const base = `/api/${r.path}`
  const writable = Object.keys(r.cols)
  const createSchema = z.object(r.cols).strict()
  const patchSchema = z.object(Object.fromEntries(writable.map((k) => [k, r.cols[k].optional()]))).strict()
  const sel = r.select ?? '*'
  const read = app.guard(`${r.perm}:read`), write = app.guard(`${r.perm}:write`)

  app.get(base, { preHandler: read }, async (req) => {
    const q = req.query as Record<string, string>
    const where: string[] = ['org_id = $1']; const params: unknown[] = [req.user.org]
    for (const f of r.filters ?? []) if (q[f] !== undefined && q[f] !== '') { params.push(q[f]); where.push(`${f}::text = $${params.length}`) }
    if (q.q && r.search?.length) { params.push(`%${q.q}%`); where.push('(' + r.search.map((c) => `${c} ilike $${params.length}`).join(' or ') + ')') }
    const limit = Math.max(1, Math.min(Math.trunc(Number(q.limit)) || 100, 500)), offset = Math.max(Math.trunc(Number(q.offset)) || 0, 0)
    const total = (await app.db.one<{ n: number }>(`select count(*)::int as n from ${r.table} where ${where.join(' and ')}`, params))!.n
    const rows = await app.db.query(`select ${sel} from ${r.table} where ${where.join(' and ')} order by ${r.sort ?? 'created_at desc'} limit ${limit} offset ${offset}`, params)
    return { data: rows, total, limit, offset }
  })
  app.get(`${base}/:id`, { preHandler: read }, async (req) => {
    const row = await app.db.one(`select ${sel} from ${r.table} where id = $1 and org_id = $2`, [(req.params as any).id, req.user.org])
    if (!row) throw notFound(r.path)
    return row
  })
  app.post(base, { preHandler: write }, async (req, reply) => {
    const body = createSchema.parse(req.body)
    const keys = Object.keys(body)
    const vals = keys.map((k) => { const v = (body as any)[k]; return v !== null && typeof v === 'object' && !Array.isArray(v) ? JSON.stringify(v) : v })
    const row = await app.db.one(`insert into ${r.table} (org_id${keys.map((k) => `, ${k}`).join('')}) values ($1${keys.map((_, i) => `, $${i + 2}`).join('')}) returning *`, [req.user.org, ...vals])
    await audit(app.db, req, `${r.path}.create`, r.table, (row as any).id)
    reply.code(201); return row
  })
  app.patch(`${base}/:id`, { preHandler: write }, async (req) => {
    const body = patchSchema.parse(req.body); const keys = Object.keys(body).filter((k) => (body as any)[k] !== undefined)
    if (!keys.length) throw badRequest('Nothing to update')
    const vals = keys.map((k) => { const v = (body as any)[k]; return v !== null && typeof v === 'object' && !Array.isArray(v) ? JSON.stringify(v) : v })
    const row = await app.db.one(`update ${r.table} set ${keys.map((k, i) => `${k} = $${i + 3}`).join(', ')} where id = $1 and org_id = $2 returning *`, [(req.params as any).id, req.user.org, ...vals])
    if (!row) throw notFound(r.path)
    await audit(app.db, req, `${r.path}.update`, r.table, (row as any).id, { fields: keys })
    return row
  })
  app.delete(`${base}/:id`, { preHandler: write }, async (req, reply) => {
    const row = await app.db.one(`delete from ${r.table} where id = $1 and org_id = $2 returning id`, [(req.params as any).id, req.user.org])
    if (!row) throw notFound(r.path)
    await audit(app.db, req, `${r.path}.delete`, r.table, (row as any).id)
    reply.code(204).send()
  })
}
export type { Col }
