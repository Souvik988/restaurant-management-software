import { useEffect, useMemo, useState } from 'react'
import { Flame, Check, Clock3, Users, AlertTriangle, Volume2, VolumeX, Maximize2, Undo2, Bike, Utensils, ShoppingBag, Globe2, Rows3, Columns3, BellRing, Sparkles, Ban, Megaphone } from 'lucide-react'
import { tickets as seed, menuById, menu, type Ticket, type Channel, type Station } from '@/data/mock'
import { stickerOf } from '@/lib/brain'
import { cn } from '@/lib/utils'
import { Stamp, Toggle, art, toast } from '@/components/ui'
import { act, kotStatus, live, reload, soldOut } from '@/lib/actions'
import { useSession } from '@/lib/session'

const chIcon = (c: Channel) => (c === 'Dine-in' ? Utensils : c === 'Takeaway' ? ShoppingBag : c === 'Swiggy' || c === 'Zomato' ? Bike : Globe2)
const chColor: Record<string, string> = { Swiggy: 'bg-[#FC8019] text-white', Zomato: 'bg-[#E23744] text-white', 'Own App': 'bg-brand-500 text-white', Website: 'bg-brand-500 text-white', 'Dine-in': 'bg-[#17110E] text-white', Takeaway: 'bg-haldi-400 text-[#17110E]', ONDC: 'bg-sky2-500 text-white', Magicpin: 'bg-plum-500 text-white' }
const ST: Record<Station, string> = { Tandoor: 'bg-tang-300', Curry: 'bg-haldi-400', Wok: 'bg-sky2-300', Grill: 'bg-plum-200', Cold: 'bg-leaf-300', Bar: 'bg-[#C9B6F2]', Pastry: 'bg-[#FFE0B8]' }
const stationOf = (t: Ticket) => menuById[t.items[0].id].station

export default function Pass() {
  const [list, setList] = useState<Ticket[]>(seed)
  const [tick, setTick] = useState(0)
  const [sec, setSec] = useState(0)
  const [sound, setSound] = useState(true)
  const [view, setView] = useState<'Rail' | 'Stations'>('Rail')
  const [filter, setFilter] = useState<'All' | 'Dine-in' | 'Delivery' | 'Takeaway'>('All')
  const [bumped, setBumped] = useState<Ticket[]>([])
  const [stamped, setStamped] = useState<string | null>(null)
  const { outletId } = useSession()
  const [eighty6, setEighty6] = useState<string[]>(() => (live() ? menu.filter((m) => !m.available).map((m) => m.id) : ['m16', 'm28']))
  useEffect(() => { const t = setInterval(() => setTick((x) => x + 1), 60000); const s = setInterval(() => setSec((x) => x + 1), 1000); return () => { clearInterval(t); clearInterval(s) } }, [])

  const shown = list.filter((t) => filter === 'All' || (filter === 'Delivery' ? !['Dine-in', 'Takeaway'].includes(t.channel) : t.channel === filter))
  const cols = useMemo(() => ({ new: shown.filter((t) => t.status === 'new'), cooking: shown.filter((t) => t.status === 'cooking'), ready: shown.filter((t) => t.status === 'ready') }), [shown])
  const advance = (t: Ticket) => {
    if (live()) { const to = t.status === 'new' ? 'cooking' : t.status === 'cooking' ? 'ready' : 'served'; act(() => kotStatus(t.id, to), () => reload(outletId!, 'tickets')) }
    if (t.status === 'ready') { setList((l) => l.filter((x) => x.id !== t.id)); setBumped((b) => [t, ...b].slice(0, 8)); toast(`KOT #${t.no} served · ${t.table ?? 'packed'}`); return }
    if (t.status === 'cooking') { setStamped(t.id); setTimeout(() => setStamped(null), 900) }
    setList((l) => l.map((x) => (x.id === t.id ? { ...x, status: t.status === 'new' ? 'cooking' : 'ready' } : x)))
  }
  const toggleItem = (tid: string, i: number) => setList((l) => l.map((x) => (x.id === tid ? { ...x, items: x.items.map((it, j) => (j === i ? { ...it, done: !it.done } : it)) } : x)))
  const recall = () => { const [b, ...rest] = bumped; if (!b) return; setBumped(rest); setList((l) => [{ ...b, status: 'ready' }, ...l]); toast(`KOT #${b.no} recalled`) }
  const allDay = useMemo(() => { const m: Record<string, number> = {}; list.forEach((t) => t.items.forEach((i) => { if (!i.done && t.status !== 'ready') m[i.id] = (m[i.id] ?? 0) + i.qty })); return Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 9) }, [list])
  const late = list.filter((t) => t.age + tick > 18).length
  const stations = [...new Set(menu.map((m) => m.station))] as Station[]

  return (
    <div className="h-full flex flex-col kraft text-[#17110E]">
      {/* Header */}
      <div className="flex items-center gap-3 px-5 h-16 border-b-[2px] border-[#17110E] bg-[#FFF8EC] shrink-0">
        <span className="w-3 h-3 rounded-full bg-brand-500 animate-pulsedot" />
        <span className="font-display font-bold text-[26px] leading-none">The Pass</span><span className="font-hand text-[18px] text-brand-600 whitespace-nowrap hidden 2xl:inline">Park Street · dinner rush</span>
        <div className="flex items-center gap-1 ml-3 p-1 rounded-xl bg-sunken border-[1.5px] border-line">{(['All', 'Dine-in', 'Delivery', 'Takeaway'] as const).map((f) => <button key={f} onClick={() => setFilter(f)} className={cn('tab whitespace-nowrap', filter === f && 'tab-on')}>{f}</button>)}</div>
        <div className="flex items-center gap-1 p-1 rounded-xl bg-sunken border-[1.5px] border-line">{([['Rail', Rows3], ['Stations', Columns3]] as const).map(([v, I]) => <button key={v} onClick={() => setView(v)} className={cn('tab flex items-center gap-1.5', view === v && 'tab-on')}><I size={14} />{v}</button>)}</div>
        <div className="flex-1" />
        <Kpi icon={Clock3} label="Avg ticket" v="11:40" />
        <Kpi icon={Flame} label="Open" v={String(list.length)} />
        <Kpi icon={AlertTriangle} label="Late" v={String(late)} hot={late > 0} />
        <Kpi icon={Users} label="Covers" v="148" />
        <button onClick={recall} className="btn btn-outline btn-sm"><Undo2 size={14} />Recall</button>
        <button onClick={() => setSound(!sound)} className="btn btn-outline btn-icon h-8 w-8">{sound ? <Volume2 size={15} /> : <VolumeX size={15} />}</button>
        <button onClick={() => document.documentElement.requestFullscreen?.()} className="btn btn-outline btn-icon h-8 w-8"><Maximize2 size={15} /></button>
      </div>

      <div className="flex-1 min-h-0 flex">
        <div className="flex-1 min-w-0 flex flex-col">
          {view === 'Rail' ? (<>
            {/* The rail */}
            <div className="relative shrink-0 px-5 pt-6 pb-3">
              <div className="absolute left-0 right-0 top-[30px] h-[12px] bg-brand-500 border-y-[2px] border-[#17110E] shadow-[0_4px_0_rgba(23,17,14,.25)]" />
              <div className="relative flex items-start gap-5 overflow-x-auto pb-3 min-h-[250px]">
                <div className="shrink-0 w-[96px] pt-9">
                  <div className="font-hand text-[18px] leading-none text-brand-600">on the rail</div>
                  <div className="font-display font-bold text-[46px] leading-none">{cols.new.length}</div>
                  <div className="text-[11px] font-semibold">new · tap FIRE</div>
                </div>
                {cols.new.map((t, i) => <PaperTicket key={t.id} t={t} age={t.age + tick} sec={sec} onAdvance={() => advance(t)} onItem={(j) => toggleItem(t.id, j)} delay={i * 80} hanging />)}
                {!cols.new.length && <div className="pt-14 flex items-center gap-3"><img src={art('chotu_party.webp')} alt="" className="w-20 animate-floaty" /><span className="font-display font-bold text-[22px]">Rail is clear. Shabaash!</span></div>}
              </div>
            </div>
            {/* Firing / heat lamp */}
            <div className="flex-1 min-h-0 grid grid-cols-2 gap-4 px-5 pb-5">
              <Lane title="Firing" sub="tick items as they finish" n={cols.cooking.length} cls="bg-[#FFF8EC]" icon={<Flame size={16} className="text-tang-500" />}>
                {cols.cooking.map((t, i) => <PaperTicket key={t.id} t={t} age={t.age + tick} sec={sec} onAdvance={() => advance(t)} onItem={(j) => toggleItem(t.id, j)} delay={i * 40} stamped={stamped === t.id} />)}
              </Lane>
              <Lane title="Ready under the heat lamp" sub="call service · bump when picked" n={cols.ready.length} cls="bg-gradient-to-b from-[#FFD9A8] to-[#FFF1DC]" icon={<BellRing size={16} className="text-brand-500 animate-wiggle" />} glow>
                {cols.ready.map((t, i) => <PaperTicket key={t.id} t={t} age={t.age + tick} sec={sec} onAdvance={() => advance(t)} onItem={(j) => toggleItem(t.id, j)} delay={i * 40} ready />)}
              </Lane>
            </div>
          </>) : (
            <div className="flex-1 min-h-0 grid gap-3 p-4" style={{ gridTemplateColumns: `repeat(${stations.length}, minmax(200px, 1fr))` }}>
              {stations.map((s) => { const ts = shown.filter((t) => t.status !== 'ready' && t.items.some((it) => menuById[it.id].station === s)); return (
                <div key={s} className="card overflow-hidden flex flex-col min-h-0">
                  <div className={cn('px-3 py-2 border-b-[1.5px] border-[#17110E] flex items-center justify-between font-display font-bold text-[18px]', ST[s])}>{s}<span className="chip bg-white/80 border border-[#17110E]">{ts.length}</span></div>
                  <div className="p-2 space-y-2 overflow-y-auto flex-1 bg-[#FFF8EC]">
                    {ts.map((t) => { const age = t.age + tick; return (
                      <div key={t.id} className={cn('paper rounded-lg border-[1.5px] p-2 text-[12px] animate-popin', age > 18 ? 'border-brand-500 animate-shake' : 'border-[#17110E]/30')}>
                        <div className="flex justify-between font-bold"><span>#{t.no} · {t.table ?? 'PKG'}</span><span className={age > 18 ? 'text-brand-600' : ''}>{Math.floor(age)}m</span></div>
                        {t.items.filter((it) => menuById[it.id].station === s).map((it, j) => <div key={j} className={cn('flex gap-1.5 mt-1', it.done && 'line-through opacity-40')}><b>{it.qty}×</b><span>{menuById[it.id].name}</span></div>)}
                      </div>
                    ) })}
                    {!ts.length && <div className="text-center text-[12px] opacity-60 py-6">All clear</div>}
                  </div>
                </div>
              ) })}
            </div>
          )}
        </div>

        {/* All-day + brain */}
        <aside className="w-[272px] shrink-0 border-l-[2px] border-[#17110E] bg-[#FFF8EC] hidden xl:flex flex-col">
          <div className="px-4 pt-3 pb-1 font-display font-bold text-[20px]">All day</div>
          <div className="flex-1 overflow-y-auto px-2">
            {allDay.map(([id, n]) => { const m = menuById[id]; const s = stickerOf(m); return (
              <div key={id} className="flex items-center gap-2.5 px-2 py-1.5 rounded-lg hover:bg-haldi-100">
                <span className="w-10 h-10 rounded-xl block-gold grid place-items-center font-display font-bold text-[18px]">{n}</span>
                {s && <img src={s} alt="" className="w-8 h-8 object-contain stk" />}
                <span className="flex-1 text-[12.5px] leading-snug font-semibold">{m.name}<span className="block text-[10.5px] opacity-60 font-normal">{m.station}</span></span>
              </div>
            ) })}
          </div>
          <div className="m-3 rounded-xl block-ink p-3 text-[12px]">
            <div className="flex items-center gap-1.5 font-display font-bold text-[15px]"><Sparkles size={13} className="text-haldi-400" />Next 30 minutes</div>
            <p className="mt-1 opacity-85">14 covers arriving + 12-pax booking at 20:15. Pre-fire <b className="text-haldi-400">8 butter naan</b> and <b className="text-haldi-400">2 tandoori chicken</b> now.</p>
            <button className="btn btn-hot btn-sm mt-2 w-full" onClick={() => toast('Prep tickets sent to Tandoor')}><Megaphone size={13} />Send prep to Tandoor</button>
          </div>
          <div className="px-4 pb-3">
            <div className="text-[12px] font-bold mb-1.5 flex items-center gap-1"><Ban size={13} className="text-brand-500" />86 board</div>
            {(live() ? [...menu].sort((a, b) => b.sold - a.sold).slice(0, 5) : menu.filter((m) => ['m16', 'm28', 'm6', 'm9'].includes(m.id))).map((m) => <div key={m.id} className="flex items-center justify-between py-1 text-[12.5px]"><span className={cn(eighty6.includes(m.id) && 'line-through text-brand-600')}>{m.name}</span><Toggle size="sm" on={!eighty6.includes(m.id)} onChange={(v) => { if (live()) act(() => soldOut(m.id, !v, outletId ?? undefined), () => reload(outletId!, 'menu')); setEighty6((e) => (v ? e.filter((x) => x !== m.id) : [...e, m.id])); toast(v ? `${m.name} back on all channels` : `${m.name} 86'd on POS, app & aggregators`, v ? 'ok' : 'hot') }} /></div>)}
          </div>
        </aside>
      </div>
    </div>
  )
}

function Lane({ title, sub, n, cls, icon, glow, children }: { title: string; sub: string; n: number; cls: string; icon: React.ReactNode; glow?: boolean; children: React.ReactNode }) {
  return (
    <div className={cn('min-h-0 flex flex-col rounded-2xl border-[2px] border-[#17110E] shadow-[4px_4px_0_#17110E] overflow-hidden relative', cls)}>
      {glow && <div className="absolute inset-x-10 -top-6 h-16 rounded-full bg-[#FFB347] blur-2xl opacity-60 animate-heat pointer-events-none" />}
      <div className="relative flex items-center gap-2 px-4 h-12 shrink-0 border-b-[1.5px] border-dashed border-[#17110E]/30">{icon}<span className="font-display font-bold text-[19px]">{title}</span><span className="font-hand text-[16px] opacity-70">{sub}</span><span className="ml-auto chip bg-[#17110E] text-white">{n}</span></div>
      <div className="relative flex-1 overflow-y-auto p-4 flex flex-wrap content-start gap-4">{children}</div>
    </div>
  )
}

function Kpi({ icon: I, label, v, hot }: { icon: typeof Clock3; label: string; v: string; hot?: boolean }) {
  return <div className={cn('hidden lg:flex items-center gap-2 px-3 h-10 rounded-xl border-[1.5px]', hot ? 'bg-brand-500 text-white border-[#17110E] animate-pulsedot' : 'border-line bg-surface')}><I size={15} /><div className="leading-tight"><div className="text-[10px] font-semibold opacity-75">{label}</div><div className="font-display font-bold text-[16px] leading-none">{v}</div></div></div>
}

function PaperTicket({ t, age, sec, onAdvance, onItem, delay, hanging, ready, stamped }: { t: Ticket; age: number; sec: number; onAdvance: () => void; onItem: (i: number) => void; delay: number; hanging?: boolean; ready?: boolean; stamped?: boolean }) {
  const late = age > 18, warn = age > 12
  const Icon = chIcon(t.channel)
  const order = ['Drink', 'Starter', 'Main', 'Dessert'] as const
  const groups = order.map((c) => ({ c, items: t.items.map((it, i) => ({ it, i })).filter((x) => x.it.course === c) })).filter((g) => g.items.length)
  const doneN = t.items.filter((i) => i.done).length
  const pct = Math.min(100, (age / 18) * 100)
  const st = stationOf(t)
  return (
    <div className={cn('relative shrink-0 w-[222px] animate-drop', hanging && 'mt-0.5')} style={{ animationDelay: `${delay}ms` }}>
      {hanging && <span className="absolute left-1/2 -translate-x-1/2 -top-3 w-6 h-9 rounded-[4px] bg-[#C8925A] border-[1.5px] border-[#17110E] z-10 shadow-[2px_2px_0_#17110E]"><span className="absolute left-1/2 top-1 bottom-1 w-[2px] -translate-x-1/2 bg-[#8A5A2B]" /></span>}
      <div className={cn('paper zigzag-b shadow-ticket rounded-t-[4px] pb-4 text-[12.5px] relative', late && 'outline outline-[3px] outline-brand-500 outline-offset-[3px]', hanging && 'origin-top animate-sway')} style={hanging ? { animationDelay: `${(t.no % 5) * 0.4}s` } : undefined}>
        <div className={cn('h-2 rounded-t-[4px]', ST[st])} />
        <div className="px-3 pt-2 pb-2 border-b-[1.5px] border-dashed border-black/20">
          <div className="flex items-center justify-between">
            <span className="font-display font-bold text-[26px] leading-none">{t.table ?? 'PKG'}</span>
            <span className={cn('px-2 py-0.5 rounded-md text-[12px] font-bold font-mono border-[1.5px] border-[#17110E]', late ? 'bg-brand-500 text-white animate-blink' : warn ? 'bg-haldi-400' : 'bg-leaf-300')}>{String(Math.floor(age)).padStart(2, '0')}:{String((sec + t.no * 7) % 60).padStart(2, '0')}</span>
          </div>
          <div className="h-1.5 mt-1.5 rounded-full bg-black/10 overflow-hidden"><div className={cn('h-full transition-all duration-1000', late ? 'bg-brand-500' : warn ? 'bg-haldi-500' : 'bg-leaf-500')} style={{ width: `${pct}%` }} /></div>
          <div className="flex items-center gap-1.5 mt-1.5 text-[11px]">
            <span className={cn('inline-flex items-center gap-1 px-1.5 py-0.5 rounded font-bold text-[10.5px]', chColor[t.channel])}><Icon size={10} />{t.channel}</span>
            <span className="font-bold">#{t.no}</span>{t.guests && <span className="opacity-60">· {t.guests} pax</span>}{t.priority && <b className="ml-auto text-brand-600">RUSH</b>}
          </div>
          <div className="text-[10.5px] opacity-60 mt-0.5">{t.server}</div>
        </div>
        {t.allergy && <div className="mx-3 mt-2 px-2 py-1 bg-brand-500 text-white text-[11px] font-bold rounded-md border border-[#17110E] flex items-center gap-1 animate-pulsedot"><AlertTriangle size={11} />{t.allergy.toUpperCase()}</div>}
        <div className="px-3 pt-1">
          {groups.map((g) => (
            <div key={g.c} className="mt-1.5">
              <div className="font-hand text-[15px] leading-none text-brand-600">{g.c}</div>
              {g.items.map(({ it, i }) => (
                <button key={i} onClick={() => onItem(i)} className={cn('w-full flex gap-2 text-left py-0.5 hover:bg-haldi-100 rounded-sm transition', it.done && 'line-through opacity-40')}>
                  <span className={cn('w-4 h-4 mt-0.5 rounded border-[1.5px] border-[#17110E] grid place-items-center shrink-0', it.done && 'bg-leaf-500 text-white')}>{it.done && <Check size={10} />}</span>
                  <span className="font-bold w-5">{it.qty}×</span>
                  <span className="flex-1 leading-snug font-medium">{menuById[it.id].name}{it.note && <span className="block text-[11px] font-bold text-brand-600 no-underline">↳ {it.note}</span>}</span>
                </button>
              ))}
            </div>
          ))}
        </div>
        <div className="px-3 mt-3">
          <button onClick={onAdvance} className={cn('w-full h-9 rounded-lg text-[12.5px] font-bold tracking-wide flex items-center justify-center gap-1.5 border-[1.5px] border-[#17110E] shadow-[2px_2px_0_#17110E] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition',
            t.status === 'new' ? 'bg-[#17110E] text-white' : t.status === 'cooking' ? 'bg-haldi-400' : 'bg-leaf-500 text-white')}>
            {t.status === 'new' ? <><Flame size={14} />FIRE</> : t.status === 'cooking' ? <><Check size={14} />READY {doneN}/{t.items.length}</> : <><BellRing size={14} />SERVED · BUMP</>}
          </button>
        </div>
        {(ready || stamped) && <div className="absolute right-3 top-14 pointer-events-none"><Stamp className="text-leaf-600 bg-white/70">Ready</Stamp></div>}
      </div>
    </div>
  )
}
