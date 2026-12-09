import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { guideFor } from '@/lib/guides'
import { ArrowDownRight, ArrowUpRight, Search, X, Sparkles, ChevronRight, Info, Lightbulb } from 'lucide-react'
import { Area, AreaChart, ResponsiveContainer } from 'recharts'
import { cn, initials } from '@/lib/utils'

/* Apna Dhaba asset helper — the customer app's own stickers, doodles and Chotu. */
export const art = (name: string) => `/apna/assets/${name}`

/* ── Page scaffolding ─────────────────────────────────────────── */
export function PageHeader({ eyebrow, title, sub, actions, children, sticker }: { eyebrow?: string; title: string; sub?: ReactNode; actions?: ReactNode; children?: ReactNode; sticker?: string }) {
  return (
    <div className="mb-7 relative">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0 flex items-end gap-4">
          {sticker && <img src={art(sticker)} alt="" className="stk w-16 h-16 object-contain animate-floaty hidden sm:block -mb-1" />}
          <div className="min-w-0">
            {eyebrow && <div className="tape text-[13px] mb-2">{eyebrow}</div>}
            <div><h1 className="h-title">{title}</h1></div>
            {sub && <p className="mt-3.5 text-[13.5px] text-sub max-w-2xl">{sub}</p>}
          </div>
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      <PageGuide />
      {children && <div className="mt-5">{children}</div>}
    </div>
  )
}

/* "About this page": plain-language what / do / tip, collapsible, remembered per screen. */
export function GuideBody({ path }: { path: string }) {
  const g = guideFor(path)
  if (!g) return <p className="text-sub text-[13px]">No guide for this screen yet.</p>
  return (
    <div className="grid md:grid-cols-[1.1fr_1.6fr] gap-x-8 gap-y-4 text-[13px]">
      <div><div className="eyebrow mb-1.5">What this is</div><p className="text-ink leading-relaxed">{g.what}</p>
        {g.tip && <p className="mt-3 flex gap-2 text-sub leading-relaxed"><Lightbulb size={15} className="shrink-0 mt-0.5 text-haldi-600" /><span><b className="text-ink">Pro tip.</b> {g.tip}</span></p>}</div>
      <div><div className="eyebrow mb-1.5">What you can do here</div>
        <ol className="space-y-2">{g.steps.map((t, i) => <li key={i} className="flex gap-2.5 leading-relaxed"><span className="w-5 h-5 shrink-0 rounded-full bg-brand-500 text-white text-[11px] font-bold grid place-items-center mt-px">{i + 1}</span><span>{t}</span></li>)}</ol></div>
    </div>
  )
}
function PageGuide() {
  const { pathname } = useLocation()
  const key = `guide.off:${pathname}`
  const [off, setOff] = useState(() => localStorage.getItem(key) === '1')
  useEffect(() => { setOff(localStorage.getItem(key) === '1') }, [key])
  if (!guideFor(pathname)) return null
  const set = (v: boolean) => { setOff(v); v ? localStorage.setItem(key, '1') : localStorage.removeItem(key) }
  if (off) return <button onClick={() => set(false)} className="mt-4 inline-flex items-center gap-1.5 text-[12px] font-semibold text-sub hover:text-brand-600"><Info size={14} />About this page</button>
  return (
    <div className="mt-5 rounded-xl border border-line bg-surface/80 p-4 relative animate-rise">
      <button onClick={() => set(true)} className="absolute top-3 right-3 text-faint hover:text-ink" aria-label="Hide guide"><X size={15} /></button>
      <div className="flex items-center gap-2 mb-3 text-[12px] font-bold text-brand-600"><Info size={14} />About this page</div>
      <GuideBody path={pathname} />
    </div>
  )
}

export function Card({ title, sub, action, children, className, pad = true, tone }: { title?: ReactNode; sub?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; pad?: boolean; tone?: Fill }) {
  return (
    <section className={cn('card overflow-hidden', className)}>
      {(title || action) && (
        <header className={cn('flex items-start justify-between gap-3 px-5 pt-4 pb-3', tone && 'border-b border-line mb-4')}>
          <div className="min-w-0">
            {title && <h3 className="text-[15px] font-bold leading-tight">{title}</h3>}
            {sub && <p className={cn('text-[12px] mt-0.5', 'text-faint')}>{sub}</p>}
          </div>
          {action}
        </header>
      )}
      <div className={cn(pad && (title ? 'px-5 pb-5' : 'p-5'))}>{children}</div>
    </section>
  )
}

/* ── Solid colour blocks ──────────────────────────────────────── */
export type Fill = 'gold' | 'red' | 'leaf' | 'sky' | 'pink' | 'tang' | 'ink'
export const fills: Record<Fill, string> = { gold: 'block-gold', red: 'block-red', leaf: 'block-leaf', sky: 'block-sky', pink: 'block-pink', tang: 'block-tang', ink: 'block-ink' }
export const fillHex: Record<Fill, string> = { gold: '#FFC93C', red: 'rgb(var(--b500))', leaf: '#9FD27F', sky: '#8FD0DA', pink: '#F7B2C4', tang: '#FF8A5B', ink: '#17110E' }

/* ── Count-up number ──────────────────────────────────────────── */
export function CountUp({ value, fmt = (n: number) => Math.round(n).toLocaleString('en-IN'), ms = 900 }: { value: number; fmt?: (n: number) => string; ms?: number }) {
  const [v, setV] = useState(0)
  const from = useRef(0)
  useEffect(() => {
    const start = performance.now(); const a = from.current
    let raf = 0
    const tick = (t: number) => { const k = Math.min(1, (t - start) / ms); const e = 1 - Math.pow(1 - k, 3); setV(a + (value - a) * e); if (k < 1) raf = requestAnimationFrame(tick); else from.current = value }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [value, ms])
  return <span className="num">{fmt(v)}</span>
}

/* ── KPI ──────────────────────────────────────────────────────── */
export function Stat({ label, value, delta, spark, icon, hint, tone = 'brand', fill, className }: { label: string; value: ReactNode; delta?: number; spark?: number[]; icon?: ReactNode; hint?: ReactNode; tone?: 'brand' | 'chili' | 'saffron' | 'plum' | 'sky' | 'leaf'; fill?: Fill; className?: string }) {
  const stroke = delta === undefined ? '#64748B' : delta >= 0 ? '#2F7D3B' : '#C0392B'
  const up = (delta ?? 0) >= 0
    return (
    <div className={cn('card card-hover p-4 relative overflow-hidden group', className)}>
      <div className="flex items-center justify-between">
        <span className="text-[12.5px] font-semibold text-sub">{label}</span>
        {icon && <span className={cn('grid place-items-center w-8 h-8 rounded-lg border-[1.5px] border-edge transition group-hover:animate-wiggle', 'bg-sunken text-sub')}>{icon}</span>}
      </div>
      <div className="mt-2 flex items-end justify-between gap-2">
        <div>
          <div className="font-display font-bold text-[30px] tracking-tight num leading-none">{value}</div>
          <div className="mt-2 flex items-center gap-1.5 text-[12px] flex-wrap">
            {delta !== undefined && (
              <span className={cn('inline-flex items-center font-bold px-1.5 rounded-md', up ? 'bg-leaf-100 text-leaf-700 dark:bg-leaf-900/50 dark:text-leaf-300' : 'bg-chili-100 text-chili-700 dark:bg-chili-900/40 dark:text-chili-300')}>
                {up ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}{Math.abs(delta).toFixed(1)}%
              </span>
            )}
            {hint && <span className="text-faint">{hint}</span>}
          </div>
        </div>
        {spark && <Spark data={spark} color={stroke} />}
      </div>
    </div>
  )
}

export function Spark({ data, color = 'rgb(var(--b500))', w = 92, h = 36 }: { data: number[]; color?: string; w?: number; h?: number }) {
  const id = `g${color.slice(1)}${w}`
  return (
    <div style={{ width: w, height: h }}>
      <ResponsiveContainer>
        <AreaChart data={data.map((v, i) => ({ i, v }))} margin={{ top: 2, bottom: 0, left: 0, right: 0 }}>
          <defs><linearGradient id={id} x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor={color} stopOpacity={0.3} /><stop offset="100%" stopColor={color} stopOpacity={0} /></linearGradient></defs>
          <Area dataKey="v" stroke={color} strokeWidth={2} fill={`url(#${id})`} isAnimationActive={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}

/* ── ServeOS Brain: "what to do next" ─────────────────────────── */
export type Advice = { tone: 'hot' | 'warn' | 'ok' | 'idea'; title: string; body: ReactNode; impact?: string; cta?: string; to?: string }
const adviceTone = { hot: 'bg-brand-500', warn: 'bg-haldi-400', ok: 'bg-leaf-400', idea: 'bg-sky2-300' }
export function Advisor({ items, title = 'ServeOS Brain says', sub = 'Ranked by rupee impact. Tap to act.', className, compact }: { items: Advice[]; title?: string; sub?: string; className?: string; compact?: boolean }) {
  const nav = useNavigate()
  const [done, setDone] = useState<number[]>([])
  return (
    <section className={cn('card overflow-hidden', className)}>
      <header className="block-ink border-0 flex items-center gap-3 px-5 py-3.5 relative overflow-hidden">
        <img src={art('chotu_cook.webp')} alt="" className="w-11 h-11 object-contain animate-floaty" />
        <div className="flex-1 min-w-0"><div className="font-display font-bold text-[19px] leading-none flex items-center gap-2"><Sparkles size={16} className="text-haldi-400" />{title}</div><div className="text-[11.5px] opacity-70 mt-1">{sub}</div></div>
        <span className="chip bg-haldi-400 text-[#17110E]">{items.length - done.length} open</span>
      </header>
      <div className={cn('divide-y divide-line', compact && 'max-h-[420px] overflow-y-auto')}>
        {items.map((a, i) => (
          <div key={i} className={cn('flex gap-3 px-5 py-3.5 transition-all', done.includes(i) && 'opacity-45')}>
            <span className={cn('mt-1 w-2.5 h-2.5 rounded-full shrink-0 border-[1.5px] border-edge', adviceTone[a.tone])} />
            <div className="flex-1 min-w-0">
              <div className={cn('font-semibold text-[13.5px]', done.includes(i) && 'line-through')}>{a.title}</div>
              <div className="text-[12.5px] text-sub mt-0.5">{a.body}</div>
            </div>
            <div className="flex flex-col items-end gap-1.5 shrink-0">
              {a.impact && <span className="font-display font-bold text-[15px] text-leaf-600 dark:text-leaf-300 whitespace-nowrap">{a.impact}</span>}
              {!done.includes(i) && <button className="btn btn-outline btn-sm h-7" onClick={() => { if (a.to) nav(a.to); else { setDone((d) => [...d, i]); toast(`Done: ${a.title}`) } }}>{a.cta ?? 'Do it'}<ChevronRight size={13} /></button>}
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

/* ── Fun bits ─────────────────────────────────────────────────── */
export const Sticker = ({ src, className, alt = '' }: { src: string; className?: string; alt?: string }) => <img src={src.startsWith('/') ? src : art(src)} alt={alt} className={cn('stk object-contain', className)} />
export function Ticker({ items, className }: { items: ReactNode[]; className?: string }) {
  return (
    <div className={cn('overflow-hidden whitespace-nowrap', className)}>
      <div className="inline-flex animate-marq">{[...items, ...items].map((t, i) => <span key={i} className="mx-5 inline-flex items-center gap-2">{t}<span className="opacity-50">✦</span></span>)}</div>
    </div>
  )
}
export function Confetti({ n = 26 }: { n?: number }) {
  const cs = ['rgb(var(--b500))', '#FFC93C', '#3E8B3A', '#8FD0DA', '#E5487F', '#FF8A5B']
  return <div className="pointer-events-none absolute inset-0 overflow-hidden">{Array.from({ length: n }, (_, i) => <i key={i} className="absolute top-0 w-2 h-3 rounded-[2px] animate-conf" style={{ left: `${(i * 37) % 100}%`, background: cs[i % cs.length], animationDelay: `${(i % 9) * 0.08}s` }} />)}</div>
}
export const Stamp = ({ children, className }: { children: ReactNode; className?: string }) => <span className={cn('inline-block font-display font-bold uppercase tracking-wider text-[13px] px-2.5 py-0.5 border-[2.5px] border-current rounded-md animate-stamp', className)}>{children}</span>
export function Meter({ value, size = 64, color = 'rgb(var(--b500))', label }: { value: number; size?: number; color?: string; label?: ReactNode }) {
  const r = size / 2 - 6, c = 2 * Math.PI * r
  return (
    <div className="relative inline-grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90"><circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgb(var(--line))" strokeWidth="7" /><circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth="7" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - Math.min(100, value) / 100)} style={{ transition: 'stroke-dashoffset 1s cubic-bezier(.22,1,.36,1)' }} /></svg>
      <span className="absolute font-display font-bold text-[15px] num">{label ?? `${Math.round(value)}%`}</span>
    </div>
  )
}
export function Bars({ rows, fmt = (n: number) => n.toLocaleString('en-IN'), color = 'bg-brand-500' }: { rows: { label: ReactNode; value: number; sub?: ReactNode; color?: string }[]; fmt?: (n: number) => string; color?: string }) {
  const max = Math.max(...rows.map((r) => r.value), 1)
  return (
    <div className="space-y-2.5">
      {rows.map((r, i) => (
        <div key={i}>
          <div className="flex items-center justify-between text-[12.5px] mb-1"><span className="font-medium truncate">{r.label}</span><span className="num font-semibold">{fmt(r.value)}{r.sub && <span className="text-faint font-normal ml-1.5">{r.sub}</span>}</span></div>
          <div className="h-2.5 rounded-full bg-sunken border border-line overflow-hidden"><div className={cn('h-full rounded-full origin-left animate-growx', r.color ?? color)} style={{ width: `${(r.value / max) * 100}%`, animationDelay: `${i * 60}ms` }} /></div>
        </div>
      ))}
    </div>
  )
}
export function KV({ k, v, strong }: { k: ReactNode; v: ReactNode; strong?: boolean }) {
  return <div className={cn('flex items-center justify-between py-1.5 text-[13px]', strong && 'font-bold text-[14px] border-t-[1.5px] border-dashed border-line pt-2.5 mt-1')}><span className={strong ? '' : 'text-sub'}>{k}</span><span className="num">{v}</span></div>
}

/* ── Atoms ─────────────────────────────────────────────────────── */
const tones = {
  green: 'bg-leaf-100 text-leaf-700 dark:bg-leaf-900/50 dark:text-leaf-200',
  red: 'bg-brand-100 text-brand-700 dark:bg-chili-900/40 dark:text-chili-200',
  amber: 'bg-haldi-200 text-haldi-700 dark:bg-saffron-700/20 dark:text-saffron-300',
  blue: 'bg-sky2-100 text-sky2-700 dark:bg-sky2-600/20 dark:text-sky2-300',
  violet: 'bg-plum-100 text-plum-700 dark:bg-plum-600/20 dark:text-plum-300',
  gray: 'bg-sunken text-sub',
  dark: 'bg-ink text-bg',
} as const
export type Tone = keyof typeof tones
export function Badge({ tone = 'gray', children, dot, className }: { tone?: Tone; children: ReactNode; dot?: boolean; className?: string }) {
  return (
    <span className={cn('chip', tones[tone], className)}>
      {dot && <span className="w-1.5 h-1.5 rounded-full bg-current opacity-80" />}
      {children}
    </span>
  )
}

const statusTone: Record<string, Tone> = {
  live: 'green', active: 'green', matched: 'green', received: 'green', delivered: 'green', confirmed: 'green', paid: 'green', 'on shift': 'green', seated: 'green', ready: 'green', healthy: 'green', online: 'green', approved: 'blue',
  new: 'red', mismatch: 'red', cancelled: 'red', 'no-show': 'red', critical: 'red', expired: 'red', offline: 'red', low: 'red',
  pending: 'amber', 'pending approval': 'amber', scheduled: 'blue', paused: 'amber', waitlist: 'amber', 'awaiting grn': 'amber', 'partially received': 'amber', preparing: 'amber', cooking: 'amber', accepted: 'blue', picked: 'violet', arrived: 'blue', 'on break': 'amber', warning: 'amber', reorder: 'amber',
  ended: 'gray', off: 'gray', draft: 'gray',
}
export const Status = ({ s }: { s: string }) => <Badge dot tone={statusTone[s.toLowerCase()] ?? (s.toLowerCase().startsWith('late') ? 'amber' : 'gray')}>{s[0].toUpperCase() + s.slice(1)}</Badge>

export function Avatar({ name, size = 32, hue }: { name: string; size?: number; hue?: number }) {
  const h = hue ?? [...name].reduce((a, c) => a + c.charCodeAt(0), 0) % 360
  return (
    <span className="inline-grid place-items-center rounded-full font-semibold shrink-0 text-white" style={{ width: size, height: size, fontSize: size * 0.36, background: `hsl(${h} 62% 46%)`, border: '1.5px solid rgb(var(--edge))' }}>
      {initials(name)}
    </span>
  )
}

export function Progress({ value, tone = 'brand', className }: { value: number; tone?: 'brand' | 'chili' | 'saffron' | 'leaf' | 'sky'; className?: string }) {
  const c = { brand: 'bg-brand-500', chili: 'bg-chili-500', saffron: 'bg-haldi-400', leaf: 'bg-leaf-500', sky: 'bg-sky2-400' }[tone]
  return <div className={cn('h-2 rounded-full bg-sunken border border-line overflow-hidden', className)}><div className={cn('h-full rounded-full transition-all duration-700', c)} style={{ width: `${Math.min(100, Math.max(0, value))}%` }} /></div>
}

export function Toggle({ on, onChange, size = 'md' }: { on: boolean; onChange?: (v: boolean) => void; size?: 'sm' | 'md' }) {
  const s = size === 'sm' ? 'w-8 h-[18px]' : 'w-10 h-[22px]'
  const k = size === 'sm' ? 'w-3.5 h-3.5' : 'w-[18px] h-[18px]'
  return (
    <button type="button" role="switch" aria-checked={on} onClick={(e) => { e.stopPropagation(); onChange?.(!on) }}
      className={cn('relative rounded-full transition-colors shrink-0', s, on ? 'bg-leaf-500' : 'bg-line', 'border-[1.5px] border-edge')}>
      <span className={cn('absolute top-[2px] left-[2px] rounded-full bg-white shadow transition-transform', k, on && (size === 'sm' ? 'translate-x-[14px]' : 'translate-x-[18px]'))} />
    </button>
  )
}

export function Segmented<T extends string>({ value, onChange, options, className }: { value: T; onChange: (v: T) => void; options: (T | { value: T; label: ReactNode })[]; className?: string }) {
  return (
    <div className={cn('inline-flex items-center gap-0.5 p-1 rounded-xl bg-sunken border-[1.5px] border-line', className)}>
      {options.map((o) => {
        const v = typeof o === 'string' ? o : o.value
        const l = typeof o === 'string' ? o : o.label
        return <button key={v} onClick={() => onChange(v)} className={cn('tab', value === v && 'tab-on')}>{l}</button>
      })}
    </div>
  )
}

export function SearchBox({ value, onChange, placeholder = 'Search…', className }: { value: string; onChange: (v: string) => void; placeholder?: string; className?: string }) {
  return (
    <label className={cn('relative block', className)}>
      <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
      <input className="input pl-9" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
    </label>
  )
}

export function Empty({ icon, title, sub, action }: { icon: ReactNode; title: string; sub?: string; action?: ReactNode }) {
  return (
    <div className="grid place-items-center text-center py-14 px-6">
      <div className="w-14 h-14 rounded-2xl block-gold shadow-hard grid place-items-center mb-3 animate-floaty">{icon}</div>
      <div className="font-semibold">{title}</div>
      {sub && <p className="text-sub text-[13px] mt-1 max-w-sm">{sub}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

/* ── Overlays ──────────────────────────────────────────────────── */
function useEsc(open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [open, onClose])
}

export function Drawer({ open, onClose, title, sub, children, footer, width = 480 }: { open: boolean; onClose: () => void; title: ReactNode; sub?: ReactNode; children: ReactNode; footer?: ReactNode; width?: number }) {
  useEsc(open, onClose)
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-black/30 backdrop-blur-[2px] animate-[rise_.2s_both]" onClick={onClose} />
      <aside className="absolute right-0 top-0 h-full bg-surface border-l-[1.5px] border-edge shadow-2xl flex flex-col animate-slidein" style={{ width: `min(${width}px, 100vw)` }}>
        <header className="flex items-start justify-between gap-3 px-6 py-5 border-b border-line">
          <div><h2 className="font-display text-[24px] font-bold leading-tight">{title}</h2>{sub && <p className="text-[12.5px] text-sub mt-0.5">{sub}</p>}</div>
          <button className="btn btn-ghost btn-icon -mr-2" onClick={onClose} aria-label="Close"><X size={18} /></button>
        </header>
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
        {footer && <footer className="px-6 py-4 border-t border-line flex justify-end gap-2 bg-sunken/40">{footer}</footer>}
      </aside>
    </div>
  )
}

export function Modal({ open, onClose, title, children, footer, width = 520 }: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; footer?: ReactNode; width?: number }) {
  useEsc(open, onClose)
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-4">
      <div className="absolute inset-0 bg-black/35 backdrop-blur-[2px]" onClick={onClose} />
      <div className="relative card shadow-pop w-full animate-popin" style={{ maxWidth: width }}>
        <header className="flex items-center justify-between px-6 pt-5 pb-3"><h2 className="font-display text-[24px] font-bold">{title}</h2><button className="btn btn-ghost btn-icon -mr-2" onClick={onClose} aria-label="Close"><X size={18} /></button></header>
        <div className="px-6 pb-5">{children}</div>
        {footer && <footer className="px-6 py-4 border-t border-line flex justify-end gap-2">{footer}</footer>}
      </div>
    </div>
  )
}

/* ── Toasts (tiny global bus) ──────────────────────────────────── */
type ToastT = { id: number; text: string; tone: 'ok' | 'hot' }
let push: ((t: ToastT) => void) | null = null
export const toast = (text: string, tone: 'ok' | 'hot' = 'ok') => push?.({ id: Date.now() + Math.random(), text, tone })
export function Toaster() {
  const [list, setList] = useState<ToastT[]>([])
  useEffect(() => {
    push = (t) => { setList((l) => [...l, t]); setTimeout(() => setList((l) => l.filter((x) => x.id !== t.id)), 2800) }
    return () => { push = null }
  }, [])
  return (
    <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[60] flex flex-col gap-2 items-center pointer-events-none">
      {list.map((t) => (
        <div key={t.id} className="pointer-events-auto animate-rise flex items-center gap-2.5 rounded-full bg-[#17110E] text-[#FFF6E8] border-[1.5px] border-[#17110E] pl-3 pr-4 py-2 text-[13px] font-semibold shadow-[3px_3px_0_#FFC93C] animate-popin">
          <span className={cn('w-2 h-2 rounded-full', t.tone === 'ok' ? 'bg-leaf-300' : 'bg-brand-400')} />{t.text}
        </div>
      ))}
    </div>
  )
}

/* ── Field ─────────────────────────────────────────────────────── */
export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="block text-[12.5px] font-semibold mb-1.5">{label}</span>
      {children}
      {hint && <span className="block text-[11.5px] text-faint mt-1">{hint}</span>}
    </label>
  )
}

export function DishTile({ id, name, hue, size = 44, veg }: { id?: string; name: string; hue: number; size?: number; veg?: boolean }) {
  const [broken, setBroken] = useState(false)
  return (
    <span className="relative inline-grid place-items-center rounded-xl shrink-0 font-display font-semibold text-white overflow-hidden bg-sunken"
      style={{ width: size, height: size, fontSize: size * 0.34, background: id && !broken ? undefined : `radial-gradient(circle at 30% 25%, hsl(${hue} 70% 62%), hsl(${(hue + 25) % 360} 60% 34%))` }}>
      {id && !broken ? <img src={`/dishes/${id}.jpg`} alt="" loading="lazy" onError={() => setBroken(true)} className="absolute inset-0 w-full h-full object-cover scale-[1.12]" />
        : <><span className="absolute inset-0 opacity-30" style={{ background: 'radial-gradient(circle at 70% 80%, rgba(0,0,0,.45), transparent 60%)' }} /><span className="relative">{initials(name)}</span></>}
      {veg !== undefined && <span className={cn('absolute bottom-1 right-1 scale-75 bg-white', veg ? 'veg' : 'nonveg')} />}
    </span>
  )
}
