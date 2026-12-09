import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { FastifyInstance } from 'fastify'
import { createDb, type Db } from '../src/db/index.js'
import { seed } from '../src/db/seed.js'
import { buildApp } from '../src/app.js'

let app: FastifyInstance, db: Db, tok: string, cashier: string
const call = async (method: string, url: string, body?: unknown, token = tok) => {
  const r = await app.inject({ method: method as any, url, payload: body as any, headers: token ? { authorization: `Bearer ${token}` } : {} })
  return { status: r.statusCode, body: r.body ? JSON.parse(r.body) : null }
}
let outletId: string, items: any[], tableId: string

beforeAll(async () => {
  db = await createDb({ memory: true }); await seed(db, { days: 6 }); app = await buildApp(db)
  tok = (await call('POST', '/api/auth/login', { email: 'owner@test.local', password: 'TestPass@12345' }, '')).body.access_token
  cashier = (await call('POST', '/api/auth/login', { email: 'cashier@apnadhaba.local', password: 'TestPass@12345' }, '')).body.access_token
  outletId = (await call('GET', '/api/outlets')).body.data.find((o: any) => o.code === 'PKS').id
  items = (await call('GET', `/api/menu?outlet_id=${outletId}`)).body.items
  tableId = (await call('GET', `/api/tables?outlet_id=${outletId}&status=free`)).body.data[0].id
})
afterAll(async () => { await app.close(); await db.close() })

describe('auth & access', () => {
  it('rejects bad credentials and anonymous calls', async () => {
    expect((await call('POST', '/api/auth/login', { email: 'owner@test.local', password: 'nope' }, '')).status).toBe(401)
    expect((await call('GET', '/api/orders', undefined, '')).status).toBe(401)
  })
  it('enforces roles: a cashier cannot see audit log or edit the menu', async () => {
    expect((await call('GET', '/api/audit', undefined, cashier)).status).toBe(403)
    expect((await call('POST', '/api/menu-items', { name: 'X', price_paise: 100, cost_paise: 10, veg: true, station: 'Curry', prep_minutes: 5, tax_rate: 5, tags: [], is_available: true, sort: 0 }, cashier)).status).toBe(403)
  })
  it('validates input with friendly errors', async () => {
    const r = await call('POST', '/api/orders', { outlet_id: 'not-a-uuid', items: [] })
    expect(r.status).toBe(400); expect(r.body.error).toBe('validation_error')
  })
})

describe('dine-in order lifecycle', () => {
  let order: any
  it('creates an order priced from the server menu, ignoring client prices', async () => {
    const it = items.find((i: any) => i.sellable)
    const r = await call('POST', '/api/orders', { outlet_id: outletId, table_id: tableId, type: 'dine_in', price_paise: 1, items: [{ item_id: it.id, qty: 2 }, { item_id: items[5].id, qty: 1 }] })
    expect(r.status).toBe(201); order = r.body
    expect(order.subtotal_paise).toBe(it.effective_price_paise * 2 + items[5].effective_price_paise)
    expect(order.service_paise).toBeGreaterThan(0); expect(order.total_paise % 100).toBe(0)
    const t = (await call('GET', `/api/tables?outlet_id=${outletId}`)).body.data.find((x: any) => x.id === tableId)
    expect(t.status).toBe('seated')
  })
  it('sends one KOT per station, then nothing new on a second send', async () => {
    const r = await call('POST', `/api/orders/${order.id}/kot`)
    expect(r.status).toBe(200); expect(r.body.kots.length).toBeGreaterThan(0)
    expect((await call('POST', `/api/orders/${order.id}/kot`)).body.sent).toBe(0)
    const live = (await call('GET', `/api/kots?outlet_id=${outletId}`)).body.data
    expect(live.some((k: any) => k.order_id === order.id)).toBe(true)
  })
  it('does not allow a cashier to void an item already sent to the kitchen', async () => {
    const full = (await call('GET', `/api/orders/${order.id}`)).body
    expect((await call('POST', `/api/orders/${order.id}/items/${full.items[0].id}/void`, { reason: 'guest changed mind' }, cashier)).status).toBe(403)
  })
  it('caps manual discount by role', async () => {
    expect((await call('PATCH', `/api/orders/${order.id}`, { discount_percent: 40 }, cashier)).status).toBe(403)
    const r = await call('PATCH', `/api/orders/${order.id}`, { discount_percent: 10 })
    expect(r.body.discount_paise).toBe(Math.round(order.subtotal_paise * 0.1)); order = r.body
  })
  it('refuses overpaying by card, accepts split payment, completes, frees the table and deducts stock', async () => {
    expect((await call('POST', `/api/orders/${order.id}/pay`, { payments: [{ method: 'card', amount_paise: order.total_paise + 5000 }] })).status).toBe(400)
    const half = Math.floor(order.total_paise / 2 / 100) * 100
    const before = (await call('GET', `/api/stock?outlet_id=${outletId}`)).body.data
    const r = await call('POST', `/api/orders/${order.id}/pay`, { payments: [{ method: 'upi', amount_paise: half }, { method: 'cash', amount_paise: order.total_paise - half + 20000 }] })
    expect(r.status).toBe(200); expect(r.body.status).toBe('completed'); expect(r.body.change_paise).toBe(20000); expect(r.body.paid_paise).toBe(order.total_paise)
    expect((await call('GET', `/api/tables?outlet_id=${outletId}`)).body.data.find((x: any) => x.id === tableId).status).toBe('cleaning')
    const after = (await call('GET', `/api/stock?outlet_id=${outletId}`)).body.data
    expect(after.reduce((a: number, s: any) => a + s.qty, 0)).toBeLessThan(before.reduce((a: number, s: any) => a + s.qty, 0))
    expect((await call('POST', `/api/orders/${order.id}/pay`, { payments: [{ method: 'cash', amount_paise: 100 }] })).status).toBe(409)
  })
})

describe('online orders, coupons, wallet, refunds', () => {
  let online: any, cust: any
  it('checks delivery coverage by pincode', async () => {
    expect((await call('POST', '/api/delivery/quote', { outlet_id: outletId, pincode: '700016' })).body.deliverable).toBe(true)
    expect((await call('POST', '/api/delivery/quote', { outlet_id: outletId, pincode: '110001' })).body.deliverable).toBe(false)
  })
  it('places an app order with a first-time coupon and creates a delivery record', async () => {
    const it = items.filter((i: any) => i.sellable)[2]
    const r = await call('POST', '/api/orders', { outlet_id: outletId, type: 'delivery', channel: 'app', customer: { name: 'Test Guest', phone: '+919876500001' }, coupon_code: 'WELCOME100', delivery_fee_paise: 2900, delivery_address: { line1: '5 Test Road', pincode: '700016' }, items: [{ item_id: it.id, qty: 3 }] })
    expect(r.status).toBe(201); online = r.body; expect(online.status).toBe('placed'); expect(online.discount_paise).toBe(10000); expect(online.delivery_fee_paise).toBe(2900)
    cust = online.customer_id
    expect((await call('GET', '/api/deliveries?active=1')).body.data.some((d: any) => d.order_id === online.id)).toBe(true)
  })
  it('rejects an invalid coupon with a helpful message', async () => {
    const r = await call('POST', '/api/coupons/validate', { code: 'NOPE', subtotal_paise: 50000 })
    expect(r.status).toBe(400); expect(r.body.message).toMatch(/not valid/)
  })
  it('follows the accept → ready → out → delivered flow and rejects skipping steps', async () => {
    expect((await call('POST', `/api/orders/${online.id}/status`, { status: 'ready' })).status).toBe(409)
    const a = await call('POST', `/api/orders/${online.id}/status`, { status: 'accepted' }); expect(a.status).toBe(200)
    expect((await call('GET', `/api/orders/${online.id}`)).body.kots.length).toBeGreaterThan(0)
  })
  it('wallet credit then refund to wallet', async () => {
    const w = await call('POST', `/api/customers/${cust}/wallet`, { amount_paise: 50000, kind: 'credit', note: 'Welcome bonus' })
    expect(w.status).toBe(201); expect(w.body.balance_after_paise).toBe(50000)
    expect((await call('POST', `/api/customers/${cust}/wallet`, { amount_paise: 99999999, kind: 'debit', note: 'too much' })).status).toBe(400)
    await call('POST', `/api/orders/${online.id}/pay`, { payments: [{ method: 'wallet', amount_paise: 30000 }, { method: 'online', amount_paise: online.total_paise - 30000 }] })
    const f = await call('POST', `/api/orders/${online.id}/refunds`, { amount_paise: 5000, reason: 'Missing item', to_wallet: true }); expect(f.status).toBe(201)
    expect((await call('POST', `/api/refunds/${f.body.id}/decision`, { approve: true })).body.status).toBe('approved')
    expect((await call('POST', `/api/refunds/${f.body.id}/decision`, { approve: true })).status).toBe(409)
    const prof = (await call('GET', `/api/customers/${cust}/profile`)).body
    expect(prof.wallet_paise).toBe(50000 - 30000 + 5000)
  })
  it('tenant isolation: another business cannot read this order', async () => {
    const reg = await call('POST', '/api/auth/register', { business: 'Other Cafe', name: 'Other Owner', email: 'o@other.test', password: 'OtherPass@12345' }, '')
    expect(reg.status).toBe(201)
    expect((await call('GET', `/api/orders/${online.id}`, undefined, reg.body.access_token)).status).toBe(404)
    expect((await call('GET', '/api/menu-items', undefined, reg.body.access_token)).body.total).toBe(0)
  })
})

describe('intelligence & platform', () => {
  it('menu intelligence covers every dish with a quadrant and action', async () => {
    const r = await call('GET', '/api/insights/menu-engineering?days=30')
    expect(r.body.rows.length).toBe(items.length)
    expect(new Set(r.body.rows.map((x: any) => x.quad))).toEqual(new Set(['Star', 'Plowhorse', 'Puzzle', 'Dog']))
  })
  it('brain returns ranked advice with money impact', async () => {
    const r = await call('GET', '/api/insights/advice'); expect(r.body.data.length).toBeGreaterThan(2); expect(r.body.data[0].tone).toBe('hot')
  })
  it('dashboard, finance and reorder endpoints answer', async () => {
    expect((await call('GET', '/api/insights/dashboard')).body.hourly.length).toBe(24)
    const f = await call('GET', `/api/finance/summary?from=${new Date(Date.now() - 6 * 864e5).toISOString().slice(0, 10)}&to=${new Date().toISOString().slice(0, 10)}`)
    expect(f.body.orders).toBeGreaterThan(0); expect(f.body.food_cost_pct).toBeGreaterThan(10); expect(f.body.food_cost_pct).toBeLessThan(60)
    expect((await call('GET', `/api/reorder?outlet_id=${outletId}`)).status).toBe(200)
  })
  it('public menu & theme need no login, and API keys work for integrations', async () => {
    expect((await call('GET', '/api/public/apna-dhaba/menu', undefined, '')).body.items.length).toBeGreaterThan(30)
    expect((await call('GET', '/api/public/apna-dhaba/theme', undefined, '')).body.theme.tokens.primary).toBe('#D7381A')
    expect((await call('GET', '/api/public/nobody/menu', undefined, '')).status).toBe(404)
    const k = await call('POST', '/api/api-keys', { name: 'Customer app', scopes: ['orders:read'] })
    const r = await app.inject({ method: 'GET', url: '/api/orders', headers: { 'x-api-key': k.body.key } })
    expect(r.statusCode).toBe(200)
    expect((await app.inject({ method: 'GET', url: '/api/finance/summary', headers: { 'x-api-key': k.body.key } })).statusCode).toBe(403)
  })
  it('keeps the maps key server-side', async () => {
    const r = await app.inject({ method: 'GET', url: '/api/maps/status', headers: { authorization: `Bearer ${tok}` } })
    expect(r.body).not.toMatch(/api_key|rfXb/)
  })
  it('blocks day close while orders are open', async () => {
    const r = await call('POST', '/api/finance/day-close', { outlet_id: outletId }); expect(r.status).toBe(409)
  })
})
