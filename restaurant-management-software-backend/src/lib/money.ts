/* All money is integer paise. Pure functions so every rule is unit-testable. */
export type Line = { price_paise: number; qty: number; tax_rate: number; modifiers_paise?: number; voided?: boolean }
export type Rules = {
  type: 'dine_in' | 'takeaway' | 'delivery'
  discount_paise?: number            // already resolved from coupon/manual
  service_rate?: number              // % of food after discount, dine-in only
  waive_service?: boolean
  packing_per_item_paise?: number    // takeaway & delivery
  delivery_fee_paise?: number
  service_tax_rate?: number          // GST on service/packing/delivery charges
}
export type Totals = { subtotal: number; discount: number; service: number; packing: number; delivery_fee: number; tax: number; round_off: number; total: number }

export function computeTotals(lines: Line[], r: Rules): Totals {
  const live = lines.filter((l) => !l.voided)
  const gross = live.map((l) => (l.price_paise + (l.modifiers_paise ?? 0)) * l.qty)
  const subtotal = gross.reduce((a, b) => a + b, 0)
  const discount = Math.min(Math.max(0, Math.round(r.discount_paise ?? 0)), subtotal)
  const food = subtotal - discount
  const service = r.type === 'dine_in' && !r.waive_service ? Math.round((food * (r.service_rate ?? 5)) / 100) : 0
  const items = live.reduce((a, l) => a + l.qty, 0)
  const packing = r.type === 'dine_in' ? 0 : items * (r.packing_per_item_paise ?? 1000)
  const delivery_fee = r.type === 'delivery' ? Math.round(r.delivery_fee_paise ?? 0) : 0
  // GST on food: each line's net share of the discount, at its own rate
  let tax = 0
  live.forEach((l, i) => { const share = subtotal ? gross[i] / subtotal : 0; tax += ((gross[i] - discount * share) * l.tax_rate) / 100 })
  tax += ((service + packing + delivery_fee) * (r.service_tax_rate ?? 5)) / 100
  tax = Math.round(tax)
  const exact = food + service + packing + delivery_fee + tax
  const total = Math.round(exact / 100) * 100 // round bill to nearest rupee
  return { subtotal, discount, service, packing, delivery_fee, tax, round_off: total - exact, total }
}

export function couponDiscount(c: { type: string; value: number; max_discount_paise?: number | null }, subtotal: number): { discount: number; freeDelivery: boolean } {
  if (c.type === 'free_delivery') return { discount: 0, freeDelivery: true }
  let d = c.type === 'percent' ? Math.round((subtotal * c.value) / 100) : c.value
  if (c.max_discount_paise != null) d = Math.min(d, c.max_discount_paise)
  return { discount: Math.min(d, subtotal), freeDelivery: false }
}
