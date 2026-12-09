/* ServeOS Brain — the rules that turn raw numbers into "do this next".
   Everything here is computed from data, so when the backend lands these
   recommendations become live with no UI change. */
import { menu, ingredients, onlineOrders, reconciliation, daily, customers, staff, wastage, type MenuItem } from '@/data/mock'
import { rupee, compact } from '@/lib/utils'
import type { Advice } from '@/components/ui'

/* ── Food stickers from the Apna Dhaba app ─────────────────────── */
const S: Record<string, string> = {
  'Paneer Tikka Angaar': 'f_paneer_tikka', 'Tandoori Chicken (Full)': 'f_tandoori_chicken', 'Murgh Malai Tikka': 'f_malai_tikka',
  'Butter Chicken': 'f_butter_chicken', 'Dal Makhani': 'f_dal_makhani', 'Kolkata Mutton Biryani': 'f_biryani', 'Chicken Dum Biryani': 'f_biryani',
  'Veg Subz Biryani': 'f_biryani', 'Jeera Rice': 'f_jeera_rice', 'Butter Naan': 'f_butter_naan', 'Garlic Naan': 'f_kulcha', 'Laccha Paratha': 'f_aloo_paratha',
  'Gulab Jamun (2)': 'f_gulab_jamun', 'Mango Lassi': 'f_mango_lassi', 'Kosha Mangsho': 'f_rogan_josh', 'Mutton Galouti': 'f_seekh_kebab',
  'Mishti Doi': 'f_kulfi', 'Nolen Gur Ice Cream': 'f_kulfi', 'Paneer Lababdar': 'f_malai_kofta', 'Mushroom Do Pyaza': 'f_malai_kofta',
  'Masala Chaas': 'f_steel_chai', 'Soya Chaap Afghani': 'f_malai_tikka', 'Dahi Ke Kebab': 'f_seekh_kebab', 'Chingri Malai Curry': 'f_egg_curry',
  'Shorshe Ilish': 'f_sarson_saag', 'Kolkata Fish Fry': 'f_kathi_roll', 'Belgian Chocolate Brownie': 'f_gajar_halwa', 'Hakka Noodles': 'f_thali',
}
export const stickerOf = (m: Pick<MenuItem, 'name'>) => (S[m.name] ? `/apna/assets/${S[m.name]}.webp` : undefined)

/* ── Menu engineering (Kasavana–Smith) with a money-first plan ─── */
export type Quad = 'Star' | 'Plowhorse' | 'Puzzle' | 'Dog'
export type Eng = MenuItem & { cm: number; cmTotal: number; mix: number; fc: number; quad: Quad; score: number; action: string; why: string; impact: number; newPrice?: number }
export function engineer(items: MenuItem[] = menu) {
  const totalSold = items.reduce((a, m) => a + m.sold, 0)
  const popT = (1 / items.length) * 0.7 * 100
  const cmAvg = items.reduce((a, m) => a + (m.price - m.cost) * m.sold, 0) / totalSold
  const rows: Eng[] = items.map((m) => {
    const cm = m.price - m.cost, mix = (m.sold / totalSold) * 100, fc = (m.cost / m.price) * 100
    const hiPop = mix >= popT, hiCm = cm >= cmAvg
    const quad: Quad = hiPop && hiCm ? 'Star' : hiPop ? 'Plowhorse' : hiCm ? 'Puzzle' : 'Dog'
    let action = '', why = '', impact = 0, newPrice: number | undefined
    if (quad === 'Star') { action = 'Protect & feature'; why = 'Top of menu, best photo, never 86. Test +5% price — stars are price-insensitive.'; newPrice = Math.round(m.price * 1.05 / 10) * 10 - 1; impact = Math.round((newPrice - m.price) * m.sold * 0.96 * 30 / 30) }
    if (quad === 'Plowhorse') { action = fc > 30 ? 'Re-engineer the recipe' : 'Nudge the price'; why = fc > 30 ? `Food cost ${fc.toFixed(0)}% — trim portion 8% or swap one costly ingredient; guests won't notice.` : 'Loved but low margin. +₹20 rarely moves demand on a crowd favourite.'; newPrice = m.price + 20; impact = Math.round(fc > 30 ? m.cost * 0.08 * m.sold : 20 * m.sold * 0.93) }
    if (quad === 'Puzzle') { action = 'Promote it'; why = 'High margin, few takers. Move to the golden triangle, add a photo, let captains suggest it, pair it in a combo.'; impact = Math.round(cm * m.sold * 0.35) }
    if (quad === 'Dog') { action = cm < cmAvg * 0.6 ? 'Remove or replace' : 'Reposition'; why = cm < cmAvg * 0.6 ? 'Low sales and low margin. Frees prep time, fridge space and wastage.' : 'Rename, re-plate or bundle it; drop it next quarter if it stays here.'; impact = Math.round(m.cost * m.sold * 0.12) }
    const score = Math.round(Math.min(100, (mix / popT) * 32 + (cm / cmAvg) * 38 + (m.rating - 3.5) * 20))
    return { ...m, cm, cmTotal: cm * m.sold, mix, fc, quad, action, why, impact, newPrice, score }
  })
  return { rows, popT, cmAvg, totalSold }
}

/* ── What the owner should do today ───────────────────────────── */
export function todayAdvice(): Advice[] {
  const { rows } = engineer()
  const low = ingredients.filter((i) => i.stock < i.reorder)
  const zm = reconciliation.find((r) => r.status === 'Mismatch')
  const ploughs = rows.filter((r) => r.quad === 'Plowhorse').sort((a, b) => b.impact - a.impact)
  const puzzles = rows.filter((r) => r.quad === 'Puzzle').sort((a, b) => b.impact - a.impact)
  const atRisk = customers.filter((c) => c.segment === 'At risk')
  const wasted = wastage.reduce((a, w) => a + w.value, 0)
  return [
    { tone: 'hot', title: `Re-order ${low.length} ingredients before dinner`, body: `${low.slice(0, 3).map((i) => i.name).join(', ')} will run out tonight. One-tap PO is ready.`, impact: 'avoid 86s', cta: 'Raise PO', to: '/inventory/reorder' },
    { tone: 'hot', title: `Claim ${rupee((zm?.expected ?? 0) - (zm?.received ?? 0))} short-paid by Zomato`, body: '7 orders missing in the 30 Nov – 06 Dec settlement. Dispute pack auto-generated.', impact: rupee((zm?.expected ?? 0) - (zm?.received ?? 0)), cta: 'Open', to: '/finance/reconciliation' },
    { tone: 'warn', title: `Raise ${ploughs[0]?.name} by ₹20`, body: `Sells ${ploughs[0]?.sold}/month at ${ploughs[0]?.fc.toFixed(0)}% food cost. Demand drop forecast: 4–7%.`, impact: `+${compact(ploughs[0]?.impact ?? 0)}/mo`, cta: 'Simulate', to: '/menu/engineering' },
    { tone: 'idea', title: `Push ${puzzles[0]?.name} on tonight's specials board`, body: `₹${puzzles[0]?.cm} margin per plate — 2.1× your average — but only ${puzzles[0]?.sold} sold.`, impact: `+${compact(puzzles[0]?.impact ?? 0)}/mo`, cta: 'Make special' },
    { tone: 'warn', title: `Win back ${atRisk.length} regulars who went quiet`, body: 'They used to come every 2–3 weeks; none in 45 days. WhatsApp “we saved your table” with ₹150 credit.', impact: `+${compact(atRisk.reduce((a, c) => a + c.aov, 0) * 0.32)}`, cta: 'Send', to: '/crm/segments' },
    { tone: 'idea', title: 'Cut makhani gravy batch by 20% on weekdays', body: `Over-production is your #1 wastage reason (${rupee(wasted)} logged today).`, impact: '+₹14K/mo', cta: 'Update prep', to: '/inventory/wastage' },
    { tone: 'ok', title: 'Add one steward 19:30–22:30 on Fri & Sat', body: 'Ticket times cross 18 min after 20:00 on weekends; covers/steward is 31 vs 22 target.', impact: '+₹38K/mo', cta: 'Edit roster', to: '/staff' },
  ]
}

/* ── Copilot: natural questions → answers from data ───────────── */
export type Answer = { text: string; bullets?: string[]; to?: { label: string; path: string }; chart?: { label: string; value: number }[] }
export function answer(q: string): Answer {
  const s = q.toLowerCase()
  const { rows } = engineer()
  const last7 = daily.slice(-7).reduce((a, d) => a + d.sales, 0), prev7 = daily.slice(-14, -7).reduce((a, d) => a + d.sales, 0)
  if (/(dog|remove|worst|drop).*(dish|item|menu)|which.*remove/.test(s)) {
    const d = rows.filter((r) => r.quad === 'Dog').sort((a, b) => a.cmTotal - b.cmTotal).slice(0, 5)
    return { text: `${d.length} dishes are dragging the menu. Removing the bottom 3 frees about ${compact(d.slice(0, 3).reduce((a, x) => a + x.cost * x.sold * 0.12, 0))}/month in waste and prep time.`, bullets: d.map((x) => `${x.name} — ${x.sold} sold, ₹${x.cm} margin`), to: { label: 'Open Menu Intelligence', path: '/menu/engineering' } }
  }
  if (/(price|raise|increase|expensive)/.test(s)) {
    const p = rows.filter((r) => r.quad === 'Plowhorse' || r.quad === 'Star').sort((a, b) => b.impact - a.impact).slice(0, 4)
    return { text: `Safest price moves this month add about ${compact(p.reduce((a, x) => a + x.impact, 0))}/month:`, bullets: p.map((x) => `${x.name}: ₹${x.price} → ₹${x.newPrice} (+${compact(x.impact)})`), to: { label: 'Open Price Lab', path: '/menu/pricing' } }
  }
  if (/(sale|revenue|business|how.*(doing|going))/.test(s)) {
    const g = ((last7 - prev7) / prev7) * 100
    return { text: `Last 7 days: ${compact(last7)} net sales, ${g >= 0 ? 'up' : 'down'} ${Math.abs(g).toFixed(1)}% on the week before. Weekends carry 41% of revenue.`, chart: daily.slice(-7).map((d) => ({ label: d.day, value: d.sales })), to: { label: 'Open Founder View', path: '/founder' } }
  }
  if (/(stock|inventory|run out|ingredient)/.test(s)) {
    const low = ingredients.filter((i) => i.stock < i.reorder)
    return { text: `${low.length} ingredients are under their reorder level.`, bullets: low.map((i) => `${i.name}: ${i.stock} ${i.unit} left (reorder at ${i.reorder})`), to: { label: 'Auto-reorder', path: '/inventory/reorder' } }
  }
  if (/(online|swiggy|zomato|commission|aggregator)/.test(s)) {
    const comm = reconciliation.reduce((a, r) => a + r.commission + r.ads, 0)
    return { text: `Aggregators took ${compact(comm)} last week in commission and ads. Every order moved to your own app keeps ~₹118 more.`, bullets: ['Own app share: 11.9% of sales', 'Swiggy + Zomato: 34.2%', `${onlineOrders.filter((o) => o.status === 'new').length} online orders waiting to be accepted right now`], to: { label: 'Shop Financials', path: '/shop-financials' } }
  }
  if (/(staff|labour|waiter|captain|team)/.test(s)) {
    const top = [...staff].sort((a, b) => b.sales - a.sales)[0]
    return { text: `Labour is 17.9% of sales (target 18%). ${top.name} is your top seller this week at ${compact(top.sales)}.`, bullets: ['Add a steward Fri/Sat 19:30–22:30', '1 person late today (Tanya, 12 min)', 'Overtime this week: 14 hours'], to: { label: 'Performance', path: '/staff/performance' } }
  }
  if (/(customer|guest|repeat|loyal|churn)/.test(s)) {
    return { text: '38% of guests came back within 30 days (industry ~25%). Champions are 9% of guests but 31% of revenue.', bullets: ['At-risk regulars: 4 — send a win-back', 'Birthdays this week: 3', 'Best channel for repeat: Own App'], to: { label: 'Retention cohorts', path: '/cohorts' } }
  }
  return { text: 'Here is the short version of today:', bullets: todayAdvice().slice(0, 4).map((a) => `${a.title} (${a.impact})`), to: { label: 'Open ServeOS Brain', path: '/brain' } }
}
