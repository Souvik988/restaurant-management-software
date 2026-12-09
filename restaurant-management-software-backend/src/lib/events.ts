import { EventEmitter } from 'node:events'
import { createHmac } from 'node:crypto'
import type { Db } from '../db/index.js'

/* In-process hub: SSE clients and webhooks subscribe to the same stream. */
export type AppEvent = { org: string; outlet?: string; type: string; data: unknown; at: string; origin?: string }
export const hub = new EventEmitter()
hub.setMaxListeners(500)

/* Cluster-safe: with a bus attached every event goes through Postgres NOTIFY, so SSE clients connected to
   ANY server instance receive it. Without a bus (single process, tests) it stays in memory. */
export const instanceId = Math.random().toString(36).slice(2, 10)
let bus: Db | null = null
export async function attachBus(db: Db) {
  bus = db
  await db.listen('rms_events', (payload) => { try { hub.emit('event', JSON.parse(payload)) } catch { /* ignore malformed */ } })
}
export function emit(org: string, type: string, data: unknown, outlet?: string) {
  const e: AppEvent = { org, outlet, type, data, at: new Date().toISOString(), origin: instanceId }
  if (!bus) return void hub.emit('event', e)
  const payload = JSON.stringify(e)
  // NOTIFY payloads are capped near 8 KB; oversize events carry ids only
  const safe = payload.length < 7500 ? payload : JSON.stringify({ ...e, data: { truncated: true } })
  bus.query('select pg_notify($1, $2)', ['rms_events', safe]).catch(() => hub.emit('event', e))
}

export function startWebhookDispatcher(db: Db, log: { warn: (o: unknown, m?: string) => void }) {
  hub.on('event', async (e: AppEvent) => {
    if (e.origin && e.origin !== instanceId) return // one delivery per event, from the instance that created it
    try {
      const hooks = await db.query<{ url: string; secret: string; events: string[] }>('select url, secret, events from webhooks where org_id = $1 and active', [e.org])
      for (const h of hooks) {
        if (h.events.length && !h.events.includes(e.type) && !h.events.includes('*')) continue
        const body = JSON.stringify(e)
        const sig = createHmac('sha256', h.secret).update(body).digest('hex')
        fetch(h.url, { method: 'POST', headers: { 'content-type': 'application/json', 'x-signature': `sha256=${sig}`, 'x-event': e.type }, body, signal: AbortSignal.timeout(5000) })
          .catch((err) => log.warn({ err: String(err), url: h.url }, 'webhook failed'))
      }
    } catch (err) { log.warn({ err: String(err) }, 'webhook dispatch error') }
  })
}
