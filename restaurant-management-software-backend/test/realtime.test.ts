import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { FastifyInstance } from 'fastify'
import { createDb, type Db } from '../src/db/index.js'
import { seed } from '../src/db/seed.js'
import { buildApp } from '../src/app.js'

let app: FastifyInstance, db: Db, base: string, tok: string, outletId: string, itemId: string
const j = async (method: string, path: string, body?: unknown, t = tok): Promise<{ status: number; body: any }> => { const r = await fetch(base + path, { method, headers: { 'content-type': 'application/json', authorization: `Bearer ${t}` }, body: method === 'GET' ? undefined : JSON.stringify(body ?? {}) }); return { status: r.status, body: await r.json().catch(() => null) } }

beforeAll(async () => {
  db = await createDb({ memory: true }); await seed(db, { days: 2 }); app = await buildApp(db)
  await app.listen({ port: 0, host: '127.0.0.1' }); base = `http://127.0.0.1:${(app.server.address() as any).port}`
  tok = (await j('POST', '/api/auth/login', { email: 'owner@test.local', password: 'TestPass@12345' }, '')).body.access_token
  outletId = (await j('GET', '/api/outlets')).body.data[0].id
  itemId = (await j('GET', `/api/menu?outlet_id=${outletId}`)).body.items.find((i: any) => i.sellable).id
})
afterAll(async () => { await app.close(); await db.close() })

describe('real-time stream', () => {
  it('rejects a real access token or junk in place of a stream ticket', async () => {
    expect((await fetch(`${base}/api/events?ticket=${tok}`)).status).toBe(401)
    expect((await fetch(`${base}/api/events?ticket=junk`)).status).toBe(401)
  })
  it('pushes a new order and its kitchen ticket to a connected client within a moment', async () => {
    const { ticket } = (await j('POST', '/api/events/ticket')).body
    const ac = new AbortController()
    const res = await fetch(`${base}/api/events?ticket=${ticket}`, { signal: ac.signal })
    expect(res.status).toBe(200)
    const reader = res.body!.getReader(); const dec = new TextDecoder(); let seen = ''
    const t0 = Date.now()
    const create = await j('POST', '/api/orders', { outlet_id: outletId, type: 'takeaway', items: [{ item_id: itemId, qty: 1 }] })
    await j('POST', `/api/orders/${create.body.id}/kot`)
    while (!(seen.includes('order.created') && seen.includes('kot.created')) && Date.now() - t0 < 3000) { const { value } = await reader.read(); seen += dec.decode(value) }
    ac.abort()
    expect(seen).toContain('order.created'); expect(seen).toContain('kot.created')
    expect(Date.now() - t0).toBeLessThan(1500)
  })
  it('never leaks one business\'s events to another', async () => {
    const other = (await j('POST', '/api/auth/register', { business: 'Spy Cafe', name: 'Spy', email: 's@spy.test', password: 'SpyPass@12345' }, '')).body.access_token
    const { ticket } = (await j('POST', '/api/events/ticket', undefined, other)).body
    const ac = new AbortController(); const res = await fetch(`${base}/api/events?ticket=${ticket}`, { signal: ac.signal })
    const reader = res.body!.getReader(); let seen = ''
    await j('POST', '/api/orders', { outlet_id: outletId, type: 'takeaway', items: [{ item_id: itemId, qty: 1 }] })
    const timer = setTimeout(() => ac.abort(), 700)
    try { while (true) { const { value, done } = await reader.read(); if (done) break; seen += new TextDecoder().decode(value) } } catch {}
    clearTimeout(timer)
    expect(seen).not.toContain('order.created')
  })
})
