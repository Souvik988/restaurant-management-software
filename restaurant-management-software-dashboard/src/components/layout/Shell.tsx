import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, Bell, ChevronDown, ChevronsLeft, Command, Moon, Plus, Search, Sun, Wifi, CornerDownLeft, Check, LogOut, Zap, Sparkles, CircleHelp } from 'lucide-react'
import Copilot from '@/components/Copilot'
import ErrorBoundary from '@/components/ErrorBoundary'
import { nav, flatNav } from '@/nav'
import { alerts, outlets, brand } from '@/data/mock'
import { cn } from '@/lib/utils'
import { Avatar, Drawer, GuideBody, Toaster } from '@/components/ui'
import { guideFor } from '@/lib/guides'
import { useSession } from '@/lib/session'
import { startLive, useLiveKey } from '@/lib/live'

/* ── App-level context: theme + outlet scope ────────────────────── */
type Ctx = { dark: boolean; setDark: (v: boolean) => void; outlet: string; setOutlet: (v: string) => void }
const AppCtx = createContext<Ctx>(null!)
export const useApp = () => useContext(AppCtx)

export function AppProvider({ children }: { children: ReactNode }) {
  const [dark, setDark] = useState(() => localStorage.getItem('theme') === 'dark')
  const session = useSession()
  const [demoOutlet, setDemoOutlet] = useState('o1')
  const outlet = session.live ? session.outletId ?? '' : demoOutlet
  const setOutlet = (id: string) => (session.live ? session.setOutletId(id) : setDemoOutlet(id))
  // real-time: connect to the server's event stream while signed in
  useEffect(() => (session.live && session.outletId ? startLive(session.outletId) : undefined), [session.live, session.outletId])
  useEffect(() => { document.documentElement.classList.toggle('dark', dark); localStorage.setItem('theme', dark ? 'dark' : 'light') }, [dark])
  return <AppCtx.Provider value={{ dark, setDark, outlet, setOutlet }}>{children}</AppCtx.Provider>
}

/* Routes that take over the whole canvas (kitchen screens & POS). */
const IMMERSIVE = ['/pass', '/kitchen', '/pos']

export default function Shell() {
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('nav') === 'c')
  const [palette, setPalette] = useState(false)
  const [ask, setAsk] = useState(false)
  const loc = useLocation()
  const navTo = useNavigate()
  const immersive = IMMERSIVE.includes(loc.pathname)
  const liveKey = useLiveKey(loc.pathname)

  useEffect(() => { localStorage.setItem('nav', collapsed ? 'c' : 'o') }, [collapsed])
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPalette((p) => !p) }
      if (e.key === 'Escape' && immersive && !document.querySelector('.fixed.inset-0.z-50')) { navTo('/') }
      if (e.key === 'F2') { e.preventDefault(); navTo('/pos') }
      if ((e.ctrlKey || e.metaKey) && e.key === 'j') { e.preventDefault(); setAsk((a) => !a) } }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [immersive])

  return (
    <div className="flex h-full">
      <Sidebar collapsed={collapsed || immersive} onToggle={() => setCollapsed((c) => !c)} />
      <div className="flex-1 min-w-0 flex flex-col">
        {immersive && <div className="flex items-center gap-3 px-4 h-11 border-b border-line bg-surface shrink-0"><button onClick={() => navTo('/')} className="btn btn-outline h-8 px-3 text-[13px]"><ArrowLeft size={15} />Back to dashboard</button><span className="text-[12px] text-faint">Press Esc to leave</span></div>}
        <Topbar onSearch={() => setPalette(true)} onAsk={() => setAsk(true)} />
        <main className={cn('flex-1 min-h-0 overflow-y-auto', !immersive && 'px-6 lg:px-8 py-7')}>
          <div key={loc.pathname + '|' + liveKey} className={cn(!immersive && 'max-w-[1500px] mx-auto animate-rise', immersive && 'h-full')}>
            <ErrorBoundary resetKey={loc.pathname}><Outlet /></ErrorBoundary>
          </div>
        </main>
      </div>
      {palette && <Palette onClose={() => setPalette(false)} />}
      <Copilot open={ask} onClose={() => setAsk(false)} />
      <Toaster />
    </div>
  )
}

function Sidebar({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const loc = useLocation()
  const activeGroup = nav.find((g) => g.items.some((i) => i.to === loc.pathname))?.label ?? 'Command'
  const [open, setOpen] = useState<string[]>(() => JSON.parse(localStorage.getItem('navOpen') ?? '["Command","Service","Online"]'))
  const [fly, setFly] = useState<string | null>(null)
  useEffect(() => { if (!open.includes(activeGroup)) setOpen((o) => [...o, activeGroup]) }, [activeGroup]) // eslint-disable-line
  useEffect(() => { localStorage.setItem('navOpen', JSON.stringify(open)) }, [open])
  const toggle = (g: string) => setOpen((o) => (o.includes(g) ? o.filter((x) => x !== g) : [...o, g]))
  return (
    <aside className={cn('shrink-0 h-full flex flex-col text-[#FFF6E8] transition-[width] duration-300 relative z-40 border-r-[2px] border-[#17110E]', collapsed ? 'w-[72px]' : 'w-[256px]')}
      style={{ background: 'rgb(var(--b500)) url(/apna/assets/paper_grain.png)', backgroundBlendMode: 'multiply' }}>
      <div className="absolute -right-24 -top-24 w-56 h-56 rounded-full burst-bg animate-spin-slow pointer-events-none opacity-60" />
      <div className={cn('relative flex items-center h-[68px] px-4 gap-2.5 shrink-0', collapsed && 'justify-center px-0')}>
        <span className="w-11 h-11 rounded-2xl bg-[#FFF6E8] border-[2px] border-[#17110E] shadow-[3px_3px_0_#17110E] grid place-items-center overflow-hidden rotate-[-4deg] hover:rotate-[4deg] transition-transform">
          <img src="/apna/assets/logo_stamp.png" alt="" className="w-10 h-10 object-contain" />
        </span>
        {!collapsed && (
          <div className="leading-none">
            <div className="font-display font-bold text-[25px] tracking-tight drop-shadow-[2px_2px_0_#17110E]">Serve<span className="text-haldi-400">OS</span></div>
            <div className="font-hand text-[15px] text-[#FFE7D8] -mt-0.5">Apna Dhaba HQ</div>
          </div>
        )}
      </div>
      <nav className="relative flex-1 overflow-y-auto overflow-x-hidden px-3 pb-4 space-y-1 [scrollbar-color:#ffffff40_transparent]">
        {nav.map((g) => {
          const isOpen = open.includes(g.label)
          const hasActive = g.label === activeGroup
          if (collapsed) return (
            <div key={g.label} className="relative" onMouseEnter={() => setFly(g.label)} onMouseLeave={() => setFly(null)}>
              <button className={cn('w-full h-11 grid place-items-center rounded-xl transition', hasActive ? 'bg-[#FFF6E8] text-[#17110E] border-[1.5px] border-[#17110E] shadow-[2px_2px_0_#17110E]' : 'hover:bg-white/15')} aria-label={g.label}><g.icon size={19} /></button>
              {fly === g.label && (
                <div className="absolute left-full top-0 pl-2 z-50">
                  <div className="card p-1.5 w-56 text-ink animate-popin">
                    <div className="tape text-[13px] mx-1.5 my-1">{g.label}</div>
                    {g.items.map((it) => <NavLink key={it.to} to={it.to} end className={({ isActive }) => cn('flex items-center gap-2.5 h-8 px-2.5 rounded-lg text-[13px]', isActive ? 'bg-brand-500 text-white font-semibold' : 'hover:bg-sunken')}><it.icon size={15} />{it.label}</NavLink>)}
                  </div>
                </div>
              )}
            </div>
          )
          return (
            <div key={g.label}>
              <button onClick={() => toggle(g.label)} className="w-full flex items-center gap-2 px-2 h-8 rounded-lg text-[#FFE7D8] hover:text-white group">
                <span className="font-hand text-[19px] leading-none">{g.label}</span>
                {hasActive && !isOpen && <span className="w-1.5 h-1.5 rounded-full bg-haldi-400" />}
                <span className="flex-1 border-b border-dashed border-white/25 mx-1" />
                <ChevronDown size={14} className={cn('transition-transform opacity-70', !isOpen && '-rotate-90')} />
              </button>
              <div className={cn('grid transition-[grid-template-rows] duration-300', isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]')}>
                <div className="overflow-hidden space-y-0.5 pb-1">
                  {g.items.map((it) => (
                    <NavLink key={it.to} to={it.to} end
                      className={({ isActive }) => cn('group relative flex items-center gap-2.5 h-9 px-2.5 rounded-xl text-[13px] transition-all',
                        isActive ? 'bg-[#FFF6E8] text-[#17110E] font-bold border-[1.5px] border-[#17110E] shadow-[3px_3px_0_#17110E] -translate-y-[1px]' : 'text-[#FFF1E6] hover:bg-white/15 hover:translate-x-0.5')}>
                      {({ isActive }) => (<>
                        <it.icon size={17} strokeWidth={isActive ? 2.4 : 1.9} className={cn('shrink-0', isActive ? 'text-brand-500' : 'group-hover:animate-wiggle')} />
                        <span className="truncate flex-1">{it.label}</span>
                        {it.neu && !it.badge && <span className="text-[9.5px] font-bold uppercase tracking-wide px-1.5 rounded bg-haldi-400 text-[#17110E] border border-[#17110E]">new</span>}
                        {it.badge && <span className={cn('min-w-[20px] h-5 px-1.5 rounded-full text-[10.5px] font-bold grid place-items-center border border-[#17110E]', it.hot ? 'bg-[#17110E] text-haldi-400' : 'bg-haldi-400 text-[#17110E]')}>{it.badge}</span>}
                      </>)}
                    </NavLink>
                  ))}
                </div>
              </div>
            </div>
          )
        })}
      </nav>
      <div className="relative border-t-[1.5px] border-[#17110E]/30 p-3 flex items-center gap-2">
        {!collapsed && <img src="/apna/assets/chotu_wave.webp" alt="" className="w-10 h-10 object-contain animate-floaty" />}
        {!collapsed && <div className="flex-1 leading-tight"><div className="font-hand text-[16px]">Chotu is watching</div><div className="text-[10.5px] text-[#FFE7D8]/80">4 outlets · all synced</div></div>}
        <button onClick={onToggle} className={cn('h-9 w-9 grid place-items-center rounded-xl bg-white/15 hover:bg-white/25', collapsed && 'mx-auto')} aria-label="Collapse sidebar">
          <ChevronsLeft size={16} className={cn('transition-transform', collapsed && 'rotate-180')} />
        </button>
      </div>
    </aside>
  )
}

function Topbar({ onSearch, onAsk }: { onSearch: () => void; onAsk: () => void }) {
  const session = useSession()
  const { dark, setDark, outlet, setOutlet } = useApp()
  const [menu, setMenu] = useState<'outlet' | 'bell' | 'me' | null>(null)
  const nav = useNavigate()
  const loc = useLocation()
  const [help, setHelp] = useState(false)
  const o = outlets.find((x) => x.id === outlet)!
  const [clock, setClock] = useState(new Date())
  useEffect(() => { const t = setInterval(() => setClock(new Date()), 30000); return () => clearInterval(t) }, [])

  return (
    <header className="h-[68px] shrink-0 border-b-[1.5px] border-edge bg-surface/90 backdrop-blur flex items-center gap-3 px-4 lg:px-6 relative z-30">
      {/* Outlet switcher */}
      <div className="relative">
        <button onClick={() => setMenu(menu === 'outlet' ? null : 'outlet')} className="flex items-center gap-2.5 h-10 pl-2 pr-3 rounded-xl hover:bg-sunken border border-transparent hover:border-line transition">
          <span className="w-8 h-8 rounded-lg block-gold grid place-items-center text-[12px] font-bold font-display">{brand.short}</span>
          <span className="text-left leading-tight hidden sm:block">
            <span className="block text-[13px] font-semibold">{o.name}</span>
            <span className="block text-[11px] text-faint">{brand.name} · {o.type}</span>
          </span>
          <ChevronDown size={14} className="text-faint" />
        </button>
        {menu === 'outlet' && (
          <Pop onClose={() => setMenu(null)} className="left-0 w-80">
            <div className="eyebrow px-3 pt-2 pb-1.5">Switch outlet</div>
            {outlets.map((x) => (
              <button key={x.id} onClick={() => { setOutlet(x.id); setMenu(null) }} className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-sunken text-left">
                <span className={cn('w-2 h-2 rounded-full', x.status === 'open' ? 'bg-brand-500' : 'bg-saffron-400')} />
                <span className="flex-1"><span className="block text-[13px] font-medium">{x.name}</span><span className="block text-[11.5px] text-faint">{x.type} · {x.area}</span></span>
                {x.id === outlet && <Check size={15} className="text-brand-600" />}
              </button>
            ))}
            <div className="border-t border-line mt-1 pt-1"><button onClick={() => { nav('/outlets'); setMenu(null) }} className="w-full px-3 py-2 rounded-lg hover:bg-sunken text-left text-[13px] text-brand-700 dark:text-brand-300 font-medium">All outlets · HQ view →</button></div>
          </Pop>
        )}
      </div>

      <button onClick={onSearch} className="hidden md:flex items-center gap-2 h-10 w-[320px] px-3 rounded-xl border-[1.5px] border-line bg-sunken/60 text-faint text-[13px] hover:border-edge transition">
        <Search size={15} /> <span className="flex-1 text-left">Search pages, orders, guests, dishes…</span>
        <kbd className="flex items-center gap-0.5 text-[10.5px] font-mono bg-surface border border-line rounded px-1.5 py-0.5"><Command size={10} />K</kbd>
      </button>

      <div className="flex-1" />

      <div className="hidden xl:flex items-center gap-3 text-[12px] text-sub mr-1 whitespace-nowrap">
        <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-leaf-500 animate-pulseok" />Live · synced</span>
        <span className="flex items-center gap-1.5"><Wifi size={13} /> 4 devices</span>
        <span className="font-display font-bold text-[16px] text-ink">{clock.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</span>
      </div>

      <button onClick={onAsk} className="btn btn-ink hidden lg:inline-flex"><Sparkles size={15} className="text-haldi-400" /> Ask ServeOS</button>
      <button onClick={() => nav('/pos')} className="btn btn-primary shine-on hidden sm:inline-flex"><Plus size={16} /> New order <kbd className="ml-1 text-[10px] font-mono opacity-70">F2</kbd></button>

      <button onClick={() => setHelp(true)} className="btn btn-ghost btn-icon" aria-label="Help for this page" title="Help for this page"><CircleHelp size={18} /></button>
      <Drawer open={help} onClose={() => setHelp(false)} title={flatNav.find((n) => n.to === loc.pathname)?.label ?? 'Help'} sub="About this page" width={560}><GuideBody path={loc.pathname} />{!guideFor(loc.pathname) && null}</Drawer>
      <button onClick={() => setDark(!dark)} className="btn btn-ghost btn-icon" aria-label="Toggle theme">{dark ? <Sun size={18} /> : <Moon size={18} />}</button>

      <div className="relative">
        <button onClick={() => setMenu(menu === 'bell' ? null : 'bell')} className="btn btn-ghost btn-icon relative" aria-label="Notifications">
          <Bell size={18} /><span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-brand-500 text-white text-[9.5px] font-bold grid place-items-center border border-edge animate-pulsedot">{alerts.length}</span>
        </button>
        {menu === 'bell' && (
          <Pop onClose={() => setMenu(null)} className="right-0 w-[380px]">
            <div className="flex items-center justify-between px-3 pt-2 pb-2"><span className="font-semibold">Needs attention</span><span className="text-[12px] text-faint">{alerts.length} alerts</span></div>
            {alerts.map((a) => (
              <button key={a.id} onClick={() => { nav(a.to); setMenu(null) }} className="w-full flex gap-3 px-3 py-2.5 rounded-lg hover:bg-sunken text-left">
                <span className={cn('mt-1.5 w-2 h-2 rounded-full shrink-0', a.tone === 'hot' ? 'bg-chili-500' : a.tone === 'warn' ? 'bg-saffron-400' : a.tone === 'ok' ? 'bg-brand-500' : 'bg-sky2-500')} />
                <span className="flex-1 min-w-0"><span className="block text-[13px] font-medium">{a.title}</span><span className="block text-[12px] text-sub truncate">{a.body}</span></span>
                <span className="text-[11px] text-faint">{a.time}</span>
              </button>
            ))}
          </Pop>
        )}
      </div>

      <div className="relative">
        <button onClick={() => setMenu(menu === 'me' ? null : 'me')} className="flex items-center gap-2 pl-1 pr-1.5 h-10 rounded-xl hover:bg-sunken"><Avatar name={session.user?.name ?? "Owner Admin"} size={30} /><ChevronDown size={14} className="text-faint hidden sm:block" /></button>
        {menu === 'me' && (
          <Pop onClose={() => setMenu(null)} className="right-0 w-60">
            <div className="px-3 py-2"><div className="font-semibold text-[13px]">{session.user?.name ?? "Owner account"}</div><div className="text-[12px] text-faint capitalize">{session.user ? `${session.user.role} · ${session.user.email}` : "Super admin · all outlets"}</div></div>
            <div className="border-t border-line my-1" />
            {[['Settings', '/settings'], ['Roles & access', '/staff/roles'], ['Audit log', '/audit']].map(([l, to]) => (
              <button key={to} onClick={() => { nav(to); setMenu(null) }} className="w-full text-left px-3 py-2 rounded-lg hover:bg-sunken text-[13px]">{l}</button>
            ))}
            <button onClick={() => { setMenu(null); session.live ? session.logout() : window.location.reload() }} className="w-full text-left px-3 py-2 rounded-lg hover:bg-sunken text-[13px] text-chili-600 flex items-center gap-2"><LogOut size={14} />Sign out</button>
          </Pop>
        )}
      </div>
    </header>
  )
}

function Pop({ children, onClose, className }: { children: ReactNode; onClose: () => void; className?: string }) {
  return (<>
    <div className="fixed inset-0 z-40" onClick={onClose} />
    <div className={cn('absolute top-[calc(100%+6px)] z-50 card shadow-lift p-1.5 animate-rise', className)}>{children}</div>
  </>)
}

/* ── ⌘K command palette ─────────────────────────────────────────── */
const quick = [
  { label: 'New dine-in order', to: '/pos', hint: 'POS' },
  { label: 'Mark an item out of stock (86)', to: '/menu', hint: 'Menu' },
  { label: 'Create a coupon', to: '/offers', hint: 'Growth' },
  { label: 'Raise a purchase order', to: '/inventory/purchase', hint: 'Supply' },
  { label: 'Close the day / Z-report', to: '/finance/cash', hint: 'Finance' },
  { label: 'Add a reservation', to: '/reservations', hint: 'Service' },
]
function Palette({ onClose }: { onClose: () => void }) {
  const [q, setQ] = useState('')
  const [i, setI] = useState(0)
  const nav = useNavigate()
  const results = useMemo(() => {
    const s = q.toLowerCase().trim()
    const pages = flatNav.filter((n) => !s || `${n.label} ${n.group} ${n.keywords ?? ''}`.toLowerCase().includes(s)).map((n) => ({ label: n.label, to: n.to, hint: n.group, icon: n.icon }))
    const acts = quick.filter((a) => !s || a.label.toLowerCase().includes(s)).map((a) => ({ ...a, icon: Zap }))
    return [...acts.slice(0, s ? 6 : 4), ...pages].slice(0, 12)
  }, [q])
  useEffect(() => setI(0), [q])
  const go = (to: string) => { nav(to); onClose() }
  return (
    <div className="fixed inset-0 z-[70] grid place-items-start justify-center pt-[12vh] px-4" onKeyDown={(e) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowDown') { e.preventDefault(); setI((x) => Math.min(x + 1, results.length - 1)) }
      if (e.key === 'ArrowUp') { e.preventDefault(); setI((x) => Math.max(x - 1, 0)) }
      if (e.key === 'Enter' && results[i]) go(results[i].to)
    }}>
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-[620px] card shadow-2xl overflow-hidden animate-rise">
        <div className="flex items-center gap-3 px-4 h-14 border-b border-line">
          <Search size={18} className="text-faint" />
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Jump to a page or run an action…" className="flex-1 bg-transparent outline-none text-[15px]" />
          <kbd className="text-[10.5px] font-mono text-faint border border-line rounded px-1.5 py-0.5">ESC</kbd>
        </div>
        <div className="max-h-[420px] overflow-y-auto p-2">
          {results.map((r, idx) => (
            <button key={r.label + r.to} onMouseEnter={() => setI(idx)} onClick={() => go(r.to)}
              className={cn('w-full flex items-center gap-3 px-3 h-11 rounded-lg text-left', idx === i ? 'bg-haldi-300 text-[#17110E] border-[1.5px] border-edge' : 'border-[1.5px] border-transparent')}>
              <r.icon size={17} className={idx === i ? 'text-brand-600' : 'text-faint'} />
              <span className="flex-1 text-[13.5px]">{r.label}</span>
              <span className="text-[11.5px] text-faint">{r.hint}</span>
              {idx === i && <CornerDownLeft size={14} className="text-faint" />}
            </button>
          ))}
          {!results.length && <div className="text-center text-sub py-10 text-[13px]">Nothing matches “{q}”</div>}
        </div>
      </div>
    </div>
  )
}
