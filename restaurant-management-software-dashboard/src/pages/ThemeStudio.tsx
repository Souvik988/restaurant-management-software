import { useEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowUp, CalendarClock, Check, Eye, EyeOff, Image, Layers, Palette, Rocket, RotateCcw, Smartphone, Sparkles, Type, Monitor, Copy, GripVertical } from 'lucide-react'
import { Badge, Card, PageHeader, Segmented, Toggle, art, toast } from '@/components/ui'
import { cn } from '@/lib/utils'

/* Your Apna Dhaba app's real screens, recoloured live from these tokens. */
const SCREENS = ['Splash', 'Home', 'Menu', 'Dish', 'Customise', 'Cart', 'Payment', 'Placed', 'Tracking', 'Rate', 'BookTable', 'Booking', 'DineIn', 'GroupOrder', 'Orders', 'Club', 'Tiffin', 'Offers', 'Profile', 'Help', 'Search', 'Onboarding', 'Login', 'Otp', 'Location', 'States', 'Main']
type Tok = { key: string; label: string; hint: string; base: string; also?: string[]; dark?: string[]; soft?: string[] }
const TOKENS: Tok[] = [
  { key: 'primary', label: 'Tamatar · primary', hint: 'Buttons, active nav, prices', base: '#D23F1C', also: ['rgb(var(--b500))', '#FF5A36'], dark: ['#9A2A10'], soft: ['#FADBCB'] },
  { key: 'ink', label: 'Syahi · ink', hint: 'Text, outlines, hard shadows', base: '#17110E', also: ['#1A1512', '#1F1A17'] },
  { key: 'paper', label: 'Kagaz · background', hint: 'App background', base: '#F1E2C8' },
  { key: 'card', label: 'Card', hint: 'Cards and sheets', base: '#FCF4E6', also: ['#FFF8EC'] },
  { key: 'kraft', label: 'Kraft', hint: 'Hero blocks, wells', base: '#E4C99D', also: ['#D9B98A'] },
  { key: 'line', label: 'Lines', hint: 'Borders, perforations', base: '#DCC5A0', also: ['#C2A06E'] },
  { key: 'haldi', label: 'Haldi · accent', hint: 'Tape labels, stars, highlights', base: '#F2C14E', also: ['#FFD25A', '#FFC93C', '#E8A33D'] },
  { key: 'hara', label: 'Hara · success', hint: 'Veg mark, done, success', base: '#3F7A3A', also: ['#3E8B3A', '#7CC86A'], soft: ['#CFE8B8', '#DDEBD3'] },
  { key: 'muted', label: 'Muted text', hint: 'Secondary text', base: '#6E6157', also: ['#4A3F37'] },
]
const DEFAULT: Record<string, string> = Object.fromEntries(TOKENS.map((t) => [t.key, t.base]))
const PRESETS: { name: string; tag: string; v: Record<string, string> }[] = [
  { name: 'Sketchbook Kraft', tag: 'Default', v: DEFAULT },
  { name: 'Diwali Night', tag: 'Festival', v: { ...DEFAULT, primary: '#E2711D', paper: '#2B1B3D', card: '#3A2752', kraft: '#4B3366', ink: '#FFF3D6', line: '#6A4E8A', haldi: '#FFC53D', muted: '#D9C7F0' } },
  { name: 'IPL Fever', tag: 'Season', v: { ...DEFAULT, primary: '#1D4ED8', haldi: '#FACC15', paper: '#E8EEF9', card: '#FFFFFF', kraft: '#C7D6F2', line: '#B5C4E3' } },
  { name: 'Monsoon Chai', tag: 'Season', v: { ...DEFAULT, primary: '#2F7A6D', paper: '#E3EDE6', card: '#F6FBF7', kraft: '#BFD8CB', line: '#A9C7B8', haldi: '#E9B949' } },
  { name: 'Holi Rang', tag: 'Festival', v: { ...DEFAULT, primary: '#E5487F', haldi: '#FFD23F', hara: '#22A06B', paper: '#FFF0F6', card: '#FFFFFF', kraft: '#FFC9DE', line: '#F4B3CB' } },
  { name: 'Christmas', tag: 'Festival', v: { ...DEFAULT, primary: '#B3122E', hara: '#1F6B3A', paper: '#F5EFE6', haldi: '#E0B84A' } },
]
const SECTIONS = ['Hero band + sunburst', 'Delivery / Takeaway / Dine-in switch', 'Typing search', 'Kya mood hai? tiles', 'Friday usual (one-tap reorder)', 'Dhaba Top 10 podium', 'Live from the kitchen', "Chef's special", 'Naya hai! (cloche reveal)', 'Book a charpai card', 'Offers strip + confetti', 'Tiffin plans']

/* colour maths */
const hx = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
const toHex = (c: number[]) => '#' + c.map((x) => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join('').toUpperCase()
const mix = (a: string, b: string, t: number) => { const A = hx(a), B = hx(b); return toHex(A.map((v, i) => v + (B[i] - v) * t)) }

function recolour(html: string, v: Record<string, string>) {
  const map: [string, string][] = []
  for (const t of TOKENS) {
    const n = v[t.key]
    if (n.toUpperCase() === t.base.toUpperCase()) continue
    map.push([t.base, n])
    t.also?.forEach((h, i) => map.push([h, i === 0 ? n : mix(n, '#FFFFFF', 0.12 * (i + 1))]))
    t.dark?.forEach((h) => map.push([h, mix(n, '#000000', 0.32)]))
    t.soft?.forEach((h, i) => map.push([h, mix(n, '#FFFFFF', 0.72 + i * 0.06)]))
  }
  let out = html
  for (const [a, b] of map) out = out.replace(new RegExp(a, 'gi'), b)
  return out
}

export function ThemeStudio() {
  const [screen, setScreen] = useState('Home')
  const [vals, setVals] = useState<Record<string, string>>(DEFAULT)
  const [tab, setTab] = useState<'Colours' | 'Sections' | 'Banners' | 'Schedule'>('Colours')
  const [mode, setMode] = useState<'Design screens' | 'Live app build'>('Live app build')
  const [device, setDevice] = useState<'phone' | 'web'>('phone')
  const [order, setOrder] = useState(SECTIONS.map((s, i) => ({ s, on: i !== 11 })))
  const [src, setSrc] = useState('')
  const raw = useRef<Record<string, string>>({})
  const frame = useRef<HTMLIFrameElement>(null)

  useEffect(() => {
    let live = true
    const go = (h: string) => live && setSrc(recolour(h, vals).replace('<head>', '<head><base href="/apna/boards/"><style>html{scrollbar-width:none}body::-webkit-scrollbar{display:none}</style>'))
    if (raw.current[screen]) go(raw.current[screen])
    else fetch(`/apna/boards/${screen}.dc.html`).then((r) => r.text()).then((t) => { raw.current[screen] = t; go(t) })
    return () => { live = false }
  }, [screen, vals])

  /* links inside the app screens switch the studio's screen instead of navigating away */
  const onLoad = () => {
    const d = frame.current?.contentDocument
    if (!d) return
    d.querySelectorAll('a[href$=".dc.html"]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); const n = (a.getAttribute('href') ?? '').replace('.dc.html', ''); if (SCREENS.includes(n)) setScreen(n) }))
  }
  const changed = TOKENS.filter((t) => vals[t.key].toUpperCase() !== t.base.toUpperCase()).length
  const move = (i: number, d: number) => setOrder((o) => { const n = [...o]; const j = i + d; if (j < 0 || j >= n.length) return o; [n[i], n[j]] = [n[j], n[i]]; return n })

  return (
    <div>
      <PageHeader eyebrow="Your customer app" title="Theme Studio" sticker="logo_stamp.png"
        sub="This is your real Apna Dhaba app. Change a colour, reorder the home page, schedule a festival theme, and see every screen update before you publish."
        actions={<><Segmented value={mode} onChange={setMode} options={['Live app build', 'Design screens']} /><button className="btn btn-outline" onClick={() => setVals(DEFAULT)}><RotateCcw size={15} />Reset</button><button className="btn btn-primary shine-on" onClick={() => toast(`Theme published to app & website · ${changed} colour changes`)}><Rocket size={15} />Publish</button></>} />

      <div className="grid xl:grid-cols-[320px_1fr_220px] gap-5 items-start">
        {/* Controls */}
        <div className="card overflow-hidden">
          <div className="flex p-2 gap-1 bg-sunken border-b-[1.5px] border-line">{(['Colours', 'Sections', 'Banners', 'Schedule'] as const).map((t) => <button key={t} onClick={() => setTab(t)} className={cn('tab flex-1 text-[12.5px] px-1', tab === t && 'tab-on')}>{t}</button>)}</div>
          <div className="p-4 max-h-[720px] overflow-y-auto">
            {tab === 'Colours' && (<>
              <div className="text-[12px] font-bold text-sub mb-2 flex items-center gap-1.5"><Sparkles size={13} />Presets</div>
              <div className="grid grid-cols-2 gap-2 mb-5">
                {PRESETS.map((p) => (
                  <button key={p.name} onClick={() => setVals(p.v)} className="soft card-hover p-2 text-left">
                    <div className="flex h-7 rounded-md overflow-hidden border border-edge">{['paper', 'primary', 'haldi', 'hara', 'ink'].map((k) => <span key={k} className="flex-1" style={{ background: p.v[k] }} />)}</div>
                    <div className="text-[12px] font-bold mt-1.5">{p.name}</div><div className="text-[10.5px] text-faint">{p.tag}</div>
                  </button>
                ))}
              </div>
              <div className="text-[12px] font-bold text-sub mb-2 flex items-center gap-1.5"><Palette size={13} />Brand tokens</div>
              <div className="space-y-2">
                {TOKENS.map((t) => (
                  <label key={t.key} className="flex items-center gap-3 soft p-2 cursor-pointer hover:border-edge">
                    <span className="relative w-10 h-10 rounded-lg border-[1.5px] border-edge shadow-hard overflow-hidden shrink-0" style={{ background: vals[t.key] }}><input type="color" value={vals[t.key]} onChange={(e) => setVals((v) => ({ ...v, [t.key]: e.target.value.toUpperCase() }))} className="absolute inset-0 opacity-0 cursor-pointer" /></span>
                    <span className="flex-1 min-w-0"><span className="block text-[13px] font-semibold">{t.label}</span><span className="block text-[11px] text-faint">{t.hint}</span></span>
                    <span className="font-mono text-[11px] text-sub">{vals[t.key]}</span>
                  </label>
                ))}
              </div>
              <div className="mt-4 soft p-3 text-[12px] flex gap-2"><Type size={15} className="shrink-0 mt-0.5" /><span>Fonts stay <b className="font-display">Kalam</b> + Instrument Sans + <span className="font-hand text-[15px]">Caveat</span> to keep the hand-lettered brand.</span></div>
            </>)}
            {tab === 'Sections' && (<>
              <div className="text-[12px] text-sub mb-3">Home page sections, top to bottom. Hidden sections stay saved.</div>
              <div className="space-y-1.5">{order.map((o, i) => (
                <div key={o.s} className={cn('flex items-center gap-2 soft p-2', !o.on && 'opacity-50')}>
                  <GripVertical size={15} className="text-faint" /><span className="w-5 text-[11px] font-bold text-faint">{i + 1}</span><span className="flex-1 text-[13px] font-medium">{o.s}</span>
                  <button className="btn btn-ghost btn-icon h-7 w-7" onClick={() => move(i, -1)} aria-label="Move up"><ArrowUp size={13} /></button>
                  <button className="btn btn-ghost btn-icon h-7 w-7" onClick={() => move(i, 1)} aria-label="Move down"><ArrowDown size={13} /></button>
                  <button className="btn btn-ghost btn-icon h-7 w-7" onClick={() => setOrder((x) => x.map((y) => (y.s === o.s ? { ...y, on: !y.on } : y)))} aria-label="Toggle">{o.on ? <Eye size={13} /> : <EyeOff size={13} />}</button>
                </div>
              ))}</div>
            </>)}
            {tab === 'Banners' && (<div className="space-y-3">
              {[['v2_hero.webp', 'Winter Dhaba Feast', 'Home hero · all users', 'Live'], ['v2_mela.webp', 'Lohri Mela weekend', 'Home hero · 13–14 Jan', 'Scheduled'], ['hero_dhaba.webp', 'Book a charpai', 'Dine-in tab', 'Live'], ['p_podium.webp', 'Top 10 this week', 'Menu top', 'Draft']].map(([img, t, w, s]) => (
                <div key={t} className="soft overflow-hidden"><img src={art(img)} alt="" className="w-full h-24 object-cover" /><div className="p-2.5 flex items-center gap-2"><div className="flex-1"><b className="text-[13px] block">{t}</b><span className="text-[11px] text-faint">{w}</span></div><Badge tone={s === 'Live' ? 'green' : s === 'Scheduled' ? 'blue' : 'gray'}>{s}</Badge></div></div>
              ))}
              <button className="btn btn-outline w-full"><Image size={15} />Upload banner</button>
            </div>)}
            {tab === 'Schedule' && (<div className="space-y-2">
              {[['Sketchbook Kraft', 'Always (fallback)', true], ['Christmas', '20 – 26 Dec', true], ['Lohri / Makar Sankranti', '12 – 15 Jan', true], ['Holi Rang', '2 – 4 Mar', false], ['IPL Fever', 'Match days only', false]].map(([n, w, on]) => (
                <div key={n as string} className="soft p-3 flex items-center gap-3"><CalendarClock size={16} className="text-brand-500" /><div className="flex-1"><b className="text-[13px] block">{n as string}</b><span className="text-[11.5px] text-faint">{w as string}</span></div><Toggle on={on as boolean} size="sm" /></div>
              ))}
              <div className="text-[12px] text-sub pt-2">Themes switch automatically at midnight IST. Users on old app versions get the fallback.</div>
            </div>)}
          </div>
        </div>

        {/* Live preview */}
        <div className="card p-4 kraft">
          <div className="flex items-center justify-between gap-3 mb-3 flex-wrap">
            <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-leaf-500 animate-pulseok" /><b className="text-[13px]">{mode === 'Design screens' ? `Live preview · ${screen}` : 'Your real v3 app (live build)'}</b>{changed > 0 && <Badge tone="red">{changed} unsaved</Badge>}</div>
            <Segmented value={device} onChange={setDevice} options={[{ value: 'phone', label: <Smartphone size={14} /> }, { value: 'web', label: <Monitor size={14} /> }]} />
          </div>
          <div className="grid place-items-center py-3">
            <div className={cn('relative bg-[#17110E] p-2.5 shadow-pop transition-all duration-500', device === 'phone' ? 'w-[412px] rounded-[48px]' : 'w-full max-w-[880px] rounded-2xl')}>
              {device === 'phone' && <div className="absolute top-3.5 left-1/2 -translate-x-1/2 w-24 h-6 rounded-full bg-black z-10" />}
              <div className={cn('overflow-hidden bg-white', device === 'phone' ? 'rounded-[38px] h-[780px]' : 'rounded-xl h-[620px]')}>
                {mode === 'Design screens'
                  ? <iframe key={device} ref={frame} title="App preview" srcDoc={src} onLoad={onLoad} className="w-full h-full border-0" />
                  : <iframe title="Live app" src="/apna-app/" className="w-full h-full border-0" />}
              </div>
            </div>
          </div>
          <p className="text-center text-[12px] text-sub">Tap buttons inside the phone to move between screens, exactly like the app.</p>
        </div>

        {/* Screen rail */}
        <div className="card p-3">
          <div className="text-[12px] font-bold text-sub px-1 mb-2 flex items-center gap-1.5"><Layers size={13} />{SCREENS.length} screens</div>
          <div className="space-y-1 max-h-[640px] overflow-y-auto pr-1">{SCREENS.map((s) => <button key={s} onClick={() => { setMode('Design screens'); setScreen(s) }} className={cn('w-full text-left h-8 px-2.5 rounded-lg text-[13px] flex items-center gap-2', screen === s && mode === 'Design screens' ? 'bg-brand-500 text-white font-bold border-[1.5px] border-edge' : 'hover:bg-sunken')}>{screen === s && mode === 'Design screens' ? <Check size={13} /> : <span className="w-[13px]" />}{s.replace(/([a-z])([A-Z])/g, '$1 $2')}</button>)}</div>
          <div className="mt-3 pt-3 border-t-[1.5px] border-dashed border-line space-y-2">
            <div className="text-[12px] font-bold">Publish checklist</div>
            {[['Contrast AA on buttons', true], ['Logo visible on dark & light', true], ['Festival end date set', changed > 0], ['Tested on 3 screens', true]].map(([l, ok]) => <div key={l as string} className="flex items-center gap-2 text-[12px]"><span className={cn('w-4 h-4 rounded grid place-items-center border border-edge', ok ? 'bg-leaf-400 text-white' : 'bg-surface')}>{ok && <Check size={11} />}</span>{l as string}</div>)}
            <button className="btn btn-outline btn-sm w-full mt-1" onClick={() => { navigator.clipboard?.writeText(JSON.stringify(vals, null, 2)); toast('Theme JSON copied for the app') }}><Copy size={13} />Copy theme JSON</button>
          </div>
        </div>
      </div>
    </div>
  )
}

