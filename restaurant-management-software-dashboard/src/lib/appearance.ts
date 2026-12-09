/* Universal / white-label appearance: font preset + accent colour, persisted per browser.
   Every client deployment can ship its own defaults by editing DEFAULTS below or via Settings → Appearance. */
export type FontKey = 'professional' | 'editorial' | 'friendly'
export type Appearance = { font: FontKey; accent: string }

export const FONT_PRESETS: Record<FontKey, { label: string; note: string; sans: string; display: string; hand: string; sample: string }> = {
  professional: {
    label: 'Professional', note: 'Inter for text and numbers, Plus Jakarta Sans for headings. Clean enterprise look.',
    sans: '"Inter Variable", Inter, system-ui, sans-serif', display: '"Plus Jakarta Sans Variable", "Plus Jakarta Sans", system-ui, sans-serif', hand: '"Inter Variable", Inter, system-ui, sans-serif', sample: 'Aa',
  },
  editorial: {
    label: 'Editorial', note: 'Inter for text, Fraunces serif for headings. Premium, boutique restaurant feel.',
    sans: '"Inter Variable", Inter, system-ui, sans-serif', display: '"Fraunces Variable", Fraunces, Georgia, serif', hand: '"Inter Variable", Inter, system-ui, sans-serif', sample: 'Aa',
  },
  friendly: {
    label: 'Apna Dhaba', note: 'The playful hand-drawn style from your customer app.',
    sans: '"Instrument Sans Variable", "Instrument Sans", system-ui, sans-serif', display: 'Kalam, "Comic Neue", cursive', hand: 'Caveat, cursive', sample: 'Aa',
  },
}

export const ACCENTS = [
  { name: 'Tamatar red', hex: '#D7381A' }, { name: 'Royal blue', hex: '#2F5BEA' }, { name: 'Emerald', hex: '#0F8F6B' },
  { name: 'Violet', hex: '#6D4AE0' }, { name: 'Saffron', hex: '#D96F0B' }, { name: 'Slate', hex: '#3B4A63' },
]

export const DEFAULTS: Appearance = { font: 'professional', accent: '#D7381A' }
const KEY = 'appearance.v1'

const hex2rgb = (h: string): [number, number, number] => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255] }
const mix = (a: [number, number, number], b: [number, number, number], t: number) => a.map((x, i) => Math.round(x + (b[i] - x) * t)).join(' ')

export function load(): Appearance {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') } } catch { return DEFAULTS }
}

export function apply(a: Appearance = load()) {
  const r = document.documentElement
  const f = FONT_PRESETS[a.font] ?? FONT_PRESETS.professional
  r.style.setProperty('--font-sans', f.sans); r.style.setProperty('--font-display', f.display); r.style.setProperty('--font-hand', f.hand)
  r.dataset.type = a.font
  const base = hex2rgb(a.accent), W: [number, number, number] = [255, 255, 255], K: [number, number, number] = [20, 10, 6]
  const scale: Record<string, string> = { 50: mix(base, W, .93), 100: mix(base, W, .84), 200: mix(base, W, .68), 300: mix(base, W, .48), 400: mix(base, W, .24), 500: base.join(' '), 600: mix(base, K, .14), 700: mix(base, K, .28), 800: mix(base, K, .42), 900: mix(base, K, .56), 950: mix(base, K, .72) }
  Object.entries(scale).forEach(([k, v]) => r.style.setProperty(`--b${k}`, v))
}

export function save(a: Appearance) { localStorage.setItem(KEY, JSON.stringify(a)); apply(a) }
