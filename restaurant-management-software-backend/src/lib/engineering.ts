/* Menu engineering (Kasavana–Smith) with price-elasticity "what if" per quadrant. Pure + tested. */
export type EngInput = { id: string; name: string; category?: string | null; price: number; cost: number; sold: number }
export type Quad = 'Star' | 'Plowhorse' | 'Puzzle' | 'Dog'
export type EngRow = EngInput & { cm: number; cm_total: number; mix_pct: number; food_cost_pct: number; quad: Quad; action: string; why: string; new_price: number | null; impact_paise: number }

const ELASTICITY: Record<Quad, number> = { Star: -0.6, Plowhorse: -1.1, Puzzle: -1.4, Dog: -1.8 }
const charm = (paise: number) => { const r = Math.round(paise / 100); return (r - (r % 10 === 0 ? 1 : r % 10 === 5 ? 1 : 0)) * 100 }

export function whatIf(price: number, cost: number, sold: number, newPrice: number, quad: Quad) {
  const q1 = Math.max(0, sold * (1 + ELASTICITY[quad] * ((newPrice - price) / price)))
  return { qty: Math.round(q1), impact: Math.round(q1 * (newPrice - cost) - sold * (price - cost)) }
}

export function engineer(items: EngInput[]) {
  const total = items.reduce((a, i) => a + i.sold, 0)
  const n = items.filter((i) => i.sold > 0 || true).length || 1
  const popThreshold = 0.7 / n                              // the 70% rule
  const cmTotal = items.reduce((a, i) => a + (i.price - i.cost) * i.sold, 0)
  const cmAvg = total ? cmTotal / total : 0                  // weighted average contribution margin per plate
  const rows: EngRow[] = items.map((i) => {
    const cm = i.price - i.cost
    const mix = total ? i.sold / total : 0
    const popular = mix >= popThreshold, profitable = cm >= cmAvg
    const quad: Quad = popular ? (profitable ? 'Star' : 'Plowhorse') : (profitable ? 'Puzzle' : 'Dog')
    let action = '', why = '', new_price: number | null = null, impact = 0
    if (quad === 'Star') { action = 'Protect and feature'; why = 'Loved and profitable. Keep the recipe and price steady, put it first on the menu.' }
    if (quad === 'Plowhorse') {
      new_price = Math.max(i.price + 500, charm(Math.round(i.price * 1.06 / 100) * 100)); const w = whatIf(i.price, i.cost, i.sold, new_price, quad); impact = w.impact
      action = 'Nudge the price'; why = `Sells well but earns only ₹${Math.round(cm / 100)} a plate. A ₹${Math.round((new_price - i.price) / 100)} rise rarely changes demand for a favourite.`
    }
    if (quad === 'Puzzle') { impact = Math.round(i.sold * 0.25 * cm); action = 'Promote it'; why = `High margin (₹${Math.round(cm / 100)}) but few orders. Move it up the menu, give it a photo, have staff suggest it.` }
    if (quad === 'Dog') { impact = Math.round(Math.max(0, i.cost * i.sold * 0.1)); action = 'Rework or remove'; why = 'Low sales and low margin. Replace it, or cut the cost and rename it once.' }
    return { ...i, cm, cm_total: cm * i.sold, mix_pct: Math.round(mix * 1000) / 10, food_cost_pct: i.price ? Math.round((i.cost / i.price) * 1000) / 10 : 0, quad, action, why, new_price, impact_paise: impact }
  })
  const quads = { Star: 0, Plowhorse: 0, Puzzle: 0, Dog: 0 } as Record<Quad, number>
  rows.forEach((r) => quads[r.quad]++)
  const score = rows.length ? Math.round(((quads.Star * 1 + quads.Plowhorse * 0.55 + quads.Puzzle * 0.55) / rows.length) * 100) : 0
  return { rows, total_sold: total, pop_threshold_pct: Math.round(popThreshold * 1000) / 10, avg_cm_paise: Math.round(cmAvg), quads, menu_score: Math.min(100, score), money_on_table_paise: rows.reduce((a, r) => a + Math.max(0, r.impact_paise), 0) }
}
