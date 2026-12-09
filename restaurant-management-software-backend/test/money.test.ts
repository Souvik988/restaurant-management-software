import { describe, expect, it } from 'vitest'
import { computeTotals, couponDiscount } from '../src/lib/money.js'
import { engineer, whatIf } from '../src/lib/engineering.js'

describe('bill maths', () => {
  it('adds service charge and GST for dine-in, rounds to the rupee', () => {
    const t = computeTotals([{ price_paise: 34900, qty: 2, tax_rate: 5 }], { type: 'dine_in' })
    expect(t.subtotal).toBe(69800)
    expect(t.service).toBe(3490)
    expect(t.total % 100).toBe(0)
    expect(t.total).toBe(Math.round((69800 + 3490 + t.tax) / 100) * 100)
  })
  it('charges packing but no service on takeaway, delivery fee on delivery', () => {
    const t = computeTotals([{ price_paise: 10000, qty: 3, tax_rate: 5 }], { type: 'delivery', delivery_fee_paise: 3900 })
    expect(t.service).toBe(0); expect(t.packing).toBe(3000); expect(t.delivery_fee).toBe(3900)
  })
  it('never lets a discount exceed the subtotal and ignores voided lines', () => {
    const t = computeTotals([{ price_paise: 10000, qty: 1, tax_rate: 5 }, { price_paise: 99999, qty: 1, tax_rate: 5, voided: true }], { type: 'takeaway', discount_paise: 999999 })
    expect(t.subtotal).toBe(10000); expect(t.discount).toBe(10000)
  })
  it('coupon caps', () => {
    expect(couponDiscount({ type: 'percent', value: 25, max_discount_paise: 25000 }, 200000).discount).toBe(25000)
    expect(couponDiscount({ type: 'flat', value: 10000 }, 5000).discount).toBe(5000)
    expect(couponDiscount({ type: 'free_delivery', value: 0 }, 5000).freeDelivery).toBe(true)
  })
})

describe('menu engineering', () => {
  const items = [
    { id: 'a', name: 'Star dish', price: 30000, cost: 6000, sold: 400 }, { id: 'b', name: 'Cheap favourite', price: 20000, cost: 15000, sold: 380 },
    { id: 'c', name: 'Hidden gem', price: 50000, cost: 10000, sold: 10 }, { id: 'd', name: 'Flop', price: 18000, cost: 14000, sold: 8 },
  ]
  it('classifies into the four quadrants', () => {
    const q = Object.fromEntries(engineer(items).rows.map((r) => [r.id, r.quad]))
    expect(q).toEqual({ a: 'Star', b: 'Plowhorse', c: 'Puzzle', d: 'Dog' })
  })
  it('suggests a higher price for a plowhorse and a positive impact', () => {
    const r = engineer(items).rows.find((x) => x.id === 'b')!
    expect(r.new_price!).toBeGreaterThan(r.price); expect(r.impact_paise).toBeGreaterThan(0)
  })
  it('what-if: a price rise on an inelastic star adds profit', () => { expect(whatIf(30000, 6000, 400, 31500, 'Star').impact).toBeGreaterThan(0) })
})
