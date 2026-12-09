import type { FastifyRequest } from 'fastify'
import type { Queryable } from '../db/index.js'

export async function audit(db: Queryable, req: FastifyRequest, action: string, entity?: string, entityId?: string, meta: Record<string, unknown> = {}) {
  try {
    await db.query('insert into audit_log (org_id, user_id, action, entity, entity_id, meta, ip) values ($1,$2,$3,$4,$5,$6,$7)',
      [req.user?.org, req.user?.sub ?? null, action, entity ?? null, entityId ?? null, JSON.stringify(meta), req.ip])
  } catch (e) { req.log.warn({ err: String(e) }, 'audit write failed') }
}
