import { useMemo, useState } from 'react'
import { Check, ChefHat, Clock3, AlertTriangle, Timer, Pause, Ban } from 'lucide-react'
import { tickets as seed, menuById, type Station, type Ticket } from '@/data/mock'
import { cn } from '@/lib/utils'
import { toast } from '@/components/ui'

const STATIONS: ('All' | Station)[] = ['All', 'Tandoor', 'Curry', 'Wok', 'Grill', 'Pastry', 'Cold']

export default function Kitchen() {
  const [station, setStation] = useState<'All' | Station>('All')
  const [list, setList] = useState<Ticket[]>(seed.filter((t) => t.status !== 'ready'))
  const [mode, setMode] = useState<'tickets' | 'items'>('tickets')

  const view = useMemo(() => list
    .map((t) => ({ ...t, items: t.items.map((it, idx) => ({ ...it, idx })).filter((it) => station === 'All' || menuById[it.id].station === station) }))
    .filter((t) => t.items.length)
    .sort((a, b) => b.age - a.age), [list, station])

  const bump = (id: string) => { setList((l) => l.filter((t) => t.id !== id)); toast('Bumped to pass') }
  const done = (tid: string, idx: number) => setList((l) => l.map((t) => (t.id === tid ? { ...t, items: t.items.map((it, j) => (j === idx ? { ...it, done: !it.done } : it)) } : t)))
  const counts = (s: string) => list.reduce((a, t) => a + t.items.filter((i) => !i.done && (s === 'All' || menuById[i.id].station === s)).reduce((x, i) => x + i.qty, 0), 0)
  const agg = useMemo(() => {
    const m: Record<string, { qty: number; tables: string[] }> = {}
    view.forEach((t) => t.items.forEach((i) => { if (i.done) return; m[i.id] ??= { qty: 0, tables: [] }; m[i.id].qty += i.qty; m[i.id].tables.push(t.table ?? `#${t.no}`) }))
    return Object.entries(m).sort((a, b) => b[1].qty - a[1].qty)
  }, [view])

  return (
    <div className="h-full flex flex-col bg-pass-bg text-pass-text">
      <div className="flex items-center gap-3 px-5 h-14 border-b border-pass-line shrink-0">
        <ChefHat size={20} className="text-chili-400" /><span className="font-display text-[19px] font-semibold">Kitchen Display</span>
        <div className="flex items-center gap-1 ml-3 overflow-x-auto">
          {STATIONS.map((s) => (
            <button key={s} onClick={() => setStation(s)} className={cn('h-9 px-3 rounded-lg text-[13px] flex items-center gap-2 border', station === s ? 'bg-white text-black border-white font-semibold' : 'border-pass-line text-pass-sub hover:text-white')}>
              {s}<span className={cn('min-w-[20px] h-5 px-1 rounded text-[11px] font-mono grid place-items-center', station === s ? 'bg-black text-white' : 'bg-white/10')}>{counts(s)}</span>
            </button>
          ))}
        </div>
        <div className="flex-1" />
        <div className="flex items-center gap-1 bg-pass-panel rounded-lg p-0.5 border border-pass-line">
          {(['tickets', 'items'] as const).map((m) => <button key={m} onClick={() => setMode(m)} className={cn('h-8 px-3 rounded-md text-[12.5px] capitalize', mode === m ? 'bg-white/10 text-white' : 'text-pass-sub')}>{m === 'items' ? 'Batch by item' : 'By ticket'}</button>)}
        </div>
        <div className="hidden lg:flex items-center gap-4 text-[12px] text-pass-sub ml-3">
          <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-brand-500" />&lt; 8m</span>
          <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-saffron-400" />8–15m</span>
          <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-chili-500" />&gt; 15m</span>
        </div>
      </div>

      {mode === 'tickets' ? (
        <div className="flex-1 overflow-y-auto p-5">
          <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))' }}>
            {view.map((t) => {
              const c = t.age > 15 ? 'chili' : t.age > 8 ? 'saffron' : 'brand'
              return (
                <div key={t.id} className="rounded-xl bg-pass-panel border border-pass-line overflow-hidden flex flex-col animate-rise">
                  <div className={cn('px-4 py-2.5 flex items-center justify-between', c === 'chili' ? 'bg-chili-600' : c === 'saffron' ? 'bg-saffron-500 text-black' : 'bg-brand-700')}>
                    <div><div className="font-bold text-[16px] leading-none">{t.table ?? t.channel}</div><div className="text-[11px] opacity-80 mt-1">KOT #{t.no} · {t.server}</div></div>
                    <div className="text-right font-mono"><div className="text-[18px] font-bold leading-none flex items-center gap-1"><Timer size={14} />{t.age}:{String((t.no * 13) % 60).padStart(2, '0')}</div><div className="text-[10.5px] opacity-80 mt-1">{t.channel}</div></div>
                  </div>
                  {t.allergy && <div className="px-4 py-1.5 bg-chili-900/60 text-chili-200 text-[12px] font-bold flex items-center gap-1.5"><AlertTriangle size={13} />{t.allergy}</div>}
                  <div className="flex-1 p-2">
                    {t.items.map((it) => (
                      <button key={it.idx} onClick={() => done(t.id, it.idx)} className={cn('w-full flex items-start gap-3 px-2 py-2 rounded-lg text-left hover:bg-white/5', it.done && 'opacity-35 line-through')}>
                        <span className="font-mono font-bold text-[17px] w-7 text-white">{it.qty}</span>
                        <span className="flex-1 text-[14px] leading-snug">{menuById[it.id].name}
                          <span className="block text-[11px] text-pass-sub no-underline">{menuById[it.id].station} · {it.course}</span>
                          {it.note && <span className="block text-[12px] text-saffron-300 font-semibold">↳ {it.note}</span>}
                        </span>
                        {it.done && <Check size={16} className="text-brand-400 mt-1" />}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-[1fr_auto_auto] gap-1.5 p-2 border-t border-pass-line">
                    <button onClick={() => bump(t.id)} className="h-10 rounded-lg bg-white text-black font-bold text-[13px] flex items-center justify-center gap-1.5 active:scale-95"><Check size={15} />BUMP</button>
                    <button onClick={() => toast(`Held #${t.no}`)} className="h-10 w-10 rounded-lg border border-pass-line grid place-items-center text-pass-sub hover:text-white"><Pause size={15} /></button>
                    <button onClick={() => toast(`Flagged #${t.no} — item unavailable`, 'hot')} className="h-10 w-10 rounded-lg border border-pass-line grid place-items-center text-pass-sub hover:text-chili-300"><Ban size={15} /></button>
                  </div>
                </div>
              )
            })}
          </div>
          {!view.length && <div className="grid place-items-center h-full text-pass-sub">All clear on {station}.</div>}
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto p-5 grid gap-3 content-start" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))' }}>
          {agg.map(([id, a]) => (
            <div key={id} className="rounded-xl bg-pass-panel border border-pass-line p-4 flex items-center gap-4">
              <span className="w-14 h-14 rounded-xl bg-white text-black font-mono font-bold text-[26px] grid place-items-center">{a.qty}</span>
              <div className="flex-1 min-w-0"><div className="text-[15px] font-semibold">{menuById[id].name}</div><div className="text-[12px] text-pass-sub truncate">{a.tables.join(' · ')}</div><div className="text-[11px] text-pass-sub mt-0.5 flex items-center gap-1"><Clock3 size={11} />{menuById[id].prep}m prep · {menuById[id].station}</div></div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
