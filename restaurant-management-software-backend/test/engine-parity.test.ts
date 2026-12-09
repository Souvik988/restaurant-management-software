import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { spawn, type ChildProcess } from 'node:child_process'
import { existsSync } from 'node:fs'
import { computeTotals, couponDiscount } from '../src/lib/money.js'
import { engineer } from '../src/lib/engineering.js'

const bin = ['engine/target/release/serveos-engine.exe', 'engine/target/release/serveos-engine'].find(existsSync)
const URL = 'http://127.0.0.1:4199'
let proc: ChildProcess
const post = async (p: string, b: unknown): Promise<any> => (await fetch(URL + p, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) })).json()
let seed = 7; const rnd = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296)

describe.skipIf(!bin)('Rust engine matches the TypeScript reference', () => {
  beforeAll(async () => {
    proc = spawn(bin!, [], { env: { ...process.env, ENGINE_ADDR: '127.0.0.1:4199' }, stdio: 'ignore' })
    for (let i = 0; i < 50; i++) { try { if ((await fetch(URL + '/health')).ok) return } catch {} await new Promise((r) => setTimeout(r, 100)) }
    throw new Error('engine did not start')
  })
  afterAll(() => { proc?.kill() })

  it('prices 3000 random carts to the paisa', async () => {
    const cases = Array.from({ length: 3000 }, () => ({
      lines: Array.from({ length: 1 + Math.floor(rnd() * 6) }, () => ({ price_paise: 1000 + Math.floor(rnd() * 90000), qty: 1 + Math.floor(rnd() * 4), tax_rate: [0, 5, 12, 18, 28][Math.floor(rnd() * 5)], modifiers_paise: rnd() < 0.2 ? 2000 : 0, voided: rnd() < 0.08 })),
      rules: { type: (['dine_in', 'takeaway', 'delivery'] as const)[Math.floor(rnd() * 3)], discount_paise: rnd() < 0.4 ? Math.floor(rnd() * 40000) : 0, waive_service: rnd() < 0.1, delivery_fee_paise: Math.floor(rnd() * 6000), service_rate: rnd() < 0.3 ? 10 : undefined },
    }))
    const rust = await post('/v1/price/batch', cases)
    cases.forEach((c, i) => expect(rust[i], JSON.stringify(c)).toEqual(computeTotals(c.lines, c.rules)))
  })
  it('applies coupons identically', async () => {
    for (const c of [{ type: 'percent', value: 25, max_discount_paise: 25000 }, { type: 'flat', value: 10000 }, { type: 'free_delivery', value: 0 }, { type: 'percent', value: 10, max_discount_paise: null }])
      for (const sub of [0, 4999, 25000, 999999]) expect(await post('/v1/coupon', { coupon: c, subtotal_paise: sub })).toEqual(couponDiscount(c, sub))
  })
  it('menu engineering is identical for a random menu', async () => {
    const items = Array.from({ length: 60 }, (_, i) => { const price = 9900 + Math.floor(rnd() * 70) * 1000; return { id: 'i' + i, name: 'Dish ' + i, category: 'Cat', price, cost: Math.floor(price * (0.2 + rnd() * 0.45)), sold: Math.floor(rnd() * rnd() * 500) } })
    const rust = await post('/v1/menu-engineering', { items }); const ts = engineer(items)
    expect(rust.quads).toEqual(ts.quads); expect(rust.menu_score).toBe(ts.menu_score); expect(rust.money_on_table_paise).toBe(ts.money_on_table_paise)
    rust.rows.forEach((r: any, i: number) => { expect(r.quad).toBe(ts.rows[i].quad); expect(r.new_price).toBe(ts.rows[i].new_price); expect(r.impact_paise).toBe(ts.rows[i].impact_paise); expect(r.why).toBe(ts.rows[i].why) })
  })
  it('forecasts a weekend-heavy week sensibly', async () => {
    const history = Array.from({ length: 56 }, (_, d) => { const dow = d % 7; return { dow, value: (dow === 5 || dow === 6 ? 900000 : 500000) * (1 + d * 0.002) } })
    const f = await post('/v1/forecast', { history, next_dow: 0, horizon: 7 })
    expect(f.points).toHaveLength(7)
    expect(f.points[5].expected).toBeGreaterThan(f.points[1].expected * 1.5)   // Friday beats Monday
  })
  it('is fast: 3000 carts in well under a second', async () => {
    const lines = [{ price_paise: 34900, qty: 2, tax_rate: 5 }], rules = { type: 'dine_in' }
    const batch = Array.from({ length: 3000 }, () => ({ lines, rules })); const t = performance.now()
    await post('/v1/price/batch', batch); expect(performance.now() - t).toBeLessThan(1000)
  })
})
