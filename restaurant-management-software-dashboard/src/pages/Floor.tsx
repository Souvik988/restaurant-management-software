import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeftRight, Combine, Split, Printer, Receipt, Sparkles, Timer, Users, Plus, PencilRuler, QrCode, BellRing, Grid3x3, Map } from 'lucide-react'
import { PageHeader, Badge, Segmented, Drawer, toast, Avatar } from '@/components/ui'
import { tables as seed, sections, menu, reservations, type Table, type TableStatus } from '@/data/mock'
import { cn, rupee } from '@/lib/utils'

export const tableTone: Record<TableStatus, { label: string; tile: string; dot: string; ring: string }> = {
  free: { label: 'Free', tile: 'bg-surface border-line text-sub', dot: 'bg-line', ring: 'border-line' },
  seated: { label: 'Seated', tile: 'bg-sky2-50 border-sky2-400/40 text-sky2-600 dark:bg-sky2-600/15 dark:text-sky2-400', dot: 'bg-sky2-500', ring: 'border-sky2-500' },
  ordered: { label: 'Ordered', tile: 'bg-brand-50 border-brand-300 text-brand-700 dark:bg-brand-900/40 dark:text-brand-200', dot: 'bg-brand-400', ring: 'border-brand-400' },
  mains: { label: 'Mains out', tile: 'bg-brand-100 border-brand-500 text-brand-800 dark:bg-brand-800/60 dark:text-brand-100', dot: 'bg-brand-600', ring: 'border-brand-600' },
  dessert: { label: 'Dessert', tile: 'bg-plum-50 border-plum-400/50 text-plum-600 dark:bg-plum-600/20 dark:text-plum-400', dot: 'bg-plum-500', ring: 'border-plum-500' },
  bill: { label: 'Bill printed', tile: 'bg-chili-50 border-chili-400 text-chili-700 dark:bg-chili-900/40 dark:text-chili-200', dot: 'bg-chili-500', ring: 'border-chili-500' },
  paid: { label: 'Paid', tile: 'bg-brand-50 border-brand-200 text-brand-600', dot: 'bg-brand-300', ring: 'border-brand-300' },
  reserved: { label: 'Reserved', tile: 'bg-saffron-50 border-saffron-300 text-saffron-700 dark:bg-saffron-700/20 dark:text-saffron-300', dot: 'bg-saffron-400', ring: 'border-saffron-400' },
  dirty: { label: 'Needs cleaning', tile: 'bg-sunken border-dashed border-faint/60 text-faint', dot: 'bg-faint', ring: 'border-faint' },
}

function Chairs({ t }: { t: Table }) {
  const chairs: { x: number; y: number; r: number }[] = []
  const pad = 9
  if (t.shape === 'round') {
    for (let i = 0; i < t.seats; i++) {
      const a = (i / t.seats) * Math.PI * 2 - Math.PI / 2
      chairs.push({ x: t.w / 2 + Math.cos(a) * (t.w / 2 + pad) - 9, y: t.h / 2 + Math.sin(a) * (t.h / 2 + pad) - 6, r: (a * 180) / Math.PI + 90 })
    }
  } else if (t.shape === 'booth') {
    return <><div className="absolute -top-3 left-1 right-1 h-3 rounded-t-lg bg-faint/25" /><div className="absolute -bottom-3 left-1 right-1 h-3 rounded-b-lg bg-faint/25" /></>
  } else {
    const per = Math.ceil(t.seats / 2)
    for (let i = 0; i < per; i++) {
      const x = (t.w / per) * (i + 0.5) - 9
      chairs.push({ x, y: -pad - 5, r: 0 })
      if (chairs.length < t.seats) chairs.push({ x, y: t.h + pad - 7, r: 180 })
    }
  }
  return <>{chairs.map((c, i) => <span key={i} className="absolute w-[18px] h-[12px] rounded-[5px] bg-faint/25" style={{ left: c.x, top: c.y, transform: `rotate(${c.r}deg)` }} />)}</>
}

export default function Floor() {
  const [list, setList] = useState(seed)
  const [section, setSection] = useState('Main Hall')
  const [view, setView] = useState<'plan' | 'grid'>('plan')
  const [sel, setSel] = useState<Table | null>(null)
  const inSec = list.filter((t) => t.section === section)
  const counts = useMemo(() => {
    const c: Record<string, number> = {}
    list.forEach((t) => (c[t.status] = (c[t.status] ?? 0) + 1))
    return c
  }, [list])
  const setStatus = (id: string, status: TableStatus) => { setList((l) => l.map((t) => (t.id === id ? { ...t, status, ...(status === 'free' ? { guests: 0, since: 0, amount: 0 } : {}) } : t))); setSel(null) }
  const W = Math.max(...inSec.map((t) => t.x + t.w)) + 60
  const H = Math.max(...inSec.map((t) => t.y + t.h)) + 60

  return (
    <div>
      <PageHeader eyebrow="Service" title="Tables & Floor" sub="Live floor plan with course tracking. Tap a table to order, move, merge, split or settle."
        actions={<>
          <Segmented value={view} onChange={setView} options={[{ value: 'plan', label: <span className="flex items-center gap-1.5"><Map size={14} />Plan</span> }, { value: 'grid', label: <span className="flex items-center gap-1.5"><Grid3x3 size={14} />Grid</span> }]} />
          <button className="btn btn-outline"><PencilRuler size={15} />Edit layout</button>
          <button className="btn btn-outline"><QrCode size={15} />Table QR codes</button>
        </>}
      />

      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <Segmented value={section} onChange={setSection} options={sections.map((s) => ({ value: s, label: <span>{s} <span className="text-faint ml-1">{list.filter((t) => t.section === s && !['free', 'reserved', 'dirty'].includes(t.status)).length}/{list.filter((t) => t.section === s).length}</span></span> }))} />
        <div className="flex flex-wrap gap-x-3.5 gap-y-1 text-[12px] text-sub">
          {(Object.keys(tableTone) as TableStatus[]).filter((s) => s !== 'paid').map((s) => <span key={s} className="flex items-center gap-1.5"><span className={cn('w-2.5 h-2.5 rounded-full', tableTone[s].dot)} />{tableTone[s].label} <b className="text-ink num">{counts[s] ?? 0}</b></span>)}
        </div>
      </div>

      <div className="grid grid-cols-1 2xl:grid-cols-[1fr_320px] gap-5">
        <div className="card overflow-auto relative">
          {view === 'plan' ? (
            <div className="relative grid-dots min-h-[520px]" style={{ width: Math.max(W, 720), height: Math.max(H, 520) }}>
              {section === 'Main Hall' && <>
                <div className="absolute right-6 top-6 bottom-6 w-12 rounded-xl border border-dashed border-line grid place-items-center"><span className="text-[10px] tracking-[.3em] text-faint [writing-mode:vertical-rl]">KITCHEN PASS</span></div>
                <div className="absolute left-6 bottom-2 text-[10px] tracking-[.3em] text-faint">ENTRANCE ↓</div>
              </>}
              {inSec.map((t) => {
                const tone = tableTone[t.status]
                const late = t.since > 75
                return (
                  <button key={t.id} onClick={() => setSel(t)} className="absolute group" style={{ left: t.x + 20, top: t.y + 24, width: t.w, height: t.h }}>
                    <Chairs t={t} />
                    <span className={cn('absolute inset-0 border-2 shadow-card transition group-hover:shadow-lift group-hover:-translate-y-0.5 flex flex-col items-center justify-center', tone.tile, t.shape === 'round' ? 'rounded-full' : 'rounded-xl', sel?.id === t.id && 'ring-4 ring-chili-400/30')}>
                      <span className="text-[15px] font-bold leading-none">{t.name}</span>
                      <span className="text-[10.5px] mt-1 opacity-80">{t.guests ? `${t.guests}/${t.seats} · ${t.since}m` : tone.label}</span>
                      {t.amount > 0 && <span className="text-[10.5px] font-semibold num">{rupee(t.amount)}</span>}
                    </span>
                    {late && <span className="absolute -top-1.5 -right-1.5 w-3.5 h-3.5 rounded-full bg-chili-500 ring-2 ring-surface animate-pulsedot" />}
                  </button>
                )
              })}
            </div>
          ) : (
            <div className="p-5 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6 gap-3">
              {inSec.map((t) => (
                <button key={t.id} onClick={() => setSel(t)} className={cn('rounded-xl border-2 p-3 text-left transition hover:shadow-lift', tableTone[t.status].tile)}>
                  <div className="flex justify-between"><span className="font-bold text-[16px]">{t.name}</span><span className="text-[11px]">{t.seats}p</span></div>
                  <div className="text-[11.5px] mt-2">{tableTone[t.status].label}</div>
                  <div className="text-[11.5px] opacity-80">{t.guests ? `${t.guests} guests · ${t.since}m` : '—'}</div>
                  <div className="font-semibold mt-1 num">{t.amount ? rupee(t.amount) : ''}</div>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-5">
          <div className="card p-4">
            <div className="flex items-center justify-between mb-3"><span className="font-semibold text-[14px]">Arriving next</span><Link to="/reservations" className="text-[12px] text-brand-700 dark:text-brand-300">All →</Link></div>
            {reservations.filter((r) => r.status === 'confirmed').slice(0, 5).map((r) => (
              <div key={r.id} className="flex items-center gap-3 py-2 border-t border-line first:border-0">
                <span className="font-mono text-[12px] w-11">{r.time}</span>
                <div className="flex-1 min-w-0"><div className="text-[13px] font-medium truncate">{r.name}</div><div className="text-[11.5px] text-faint truncate">{r.pax} pax · {r.table ?? 'unassigned'}{r.occasion ? ` · ${r.occasion}` : ''}</div></div>
              </div>
            ))}
          </div>
          <div className="card p-4">
            <div className="font-semibold text-[14px] mb-3">Server sections</div>
            {['Rahul', 'Sneha', 'Arif', 'Moumita'].map((s) => {
              const mine = list.filter((t) => t.server === s && t.guests)
              return (
                <div key={s} className="flex items-center gap-3 py-2">
                  <Avatar name={s} size={28} />
                  <div className="flex-1"><div className="text-[13px] font-medium">{s}</div><div className="text-[11.5px] text-faint">{mine.length} tables · {mine.reduce((a, t) => a + t.guests, 0)} covers</div></div>
                  <span className="text-[13px] font-semibold num">{rupee(mine.reduce((a, t) => a + t.amount, 0))}</span>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      <TableDrawer t={sel} onClose={() => setSel(null)} setStatus={setStatus} />
    </div>
  )
}

function TableDrawer({ t, onClose, setStatus }: { t: Table | null; onClose: () => void; setStatus: (id: string, s: TableStatus) => void }) {
  if (!t) return null
  const items = menu.filter((_, i) => (i * 7 + t.name.charCodeAt(1)) % 9 === 0).slice(0, 5)
  const busy = t.guests > 0
  return (
    <Drawer open onClose={onClose} title={`Table ${t.name}`} sub={`${t.section} · ${t.seats} seats · Server ${t.server}`} width={460}
      footer={busy ? <>
        <button className="btn btn-outline" onClick={() => { setStatus(t.id, 'bill'); toast(`Bill printed for ${t.name}`) }}><Printer size={15} />Print bill</button>
        <Link to="/pos" className="btn btn-primary"><Receipt size={15} />Settle {rupee(t.amount)}</Link>
      </> : <>
        {t.status === 'dirty' && <button className="btn btn-outline" onClick={() => { setStatus(t.id, 'free'); toast(`${t.name} marked clean`) }}><Sparkles size={15} />Mark clean</button>}
        <Link to="/pos" className="btn btn-hot"><Plus size={15} />Seat & start order</Link>
      </>}>
      <div className="flex items-center gap-2 mb-5">
        <Badge tone={busy ? 'green' : 'gray'} dot>{tableTone[t.status].label}</Badge>
        {busy && <Badge tone={t.since > 75 ? 'red' : 'gray'}><Timer size={11} />{t.since} min</Badge>}
        {busy && <Badge><Users size={11} />{t.guests} guests</Badge>}
      </div>
      {busy && <>
        <div className="eyebrow mb-2">Course progress</div>
        <div className="flex gap-1.5 mb-6">
          {['Seated', 'Drinks', 'Starters', 'Mains', 'Dessert', 'Bill'].map((c, i) => {
            const at = ['seated', 'ordered', 'ordered', 'mains', 'dessert', 'bill'].indexOf(t.status)
            return <div key={c} className="flex-1"><div className={cn('h-1.5 rounded-full', i <= at + 1 ? 'bg-brand-500' : 'bg-sunken')} /><div className="text-[10.5px] text-faint mt-1">{c}</div></div>
          })}
        </div>
        <div className="eyebrow mb-2">On the table</div>
        <div className="divide-y divide-line border border-line rounded-xl mb-6">
          {items.map((m, i) => (
            <div key={m.id} className="flex items-center gap-3 px-3.5 py-2.5 text-[13px]">
              <span className={m.veg ? 'veg' : 'nonveg'} /><span className="flex-1">{m.name}</span><span className="text-faint">×{(i % 2) + 1}</span><span className="num w-16 text-right">{rupee(m.price * ((i % 2) + 1))}</span>
            </div>
          ))}
        </div>
      </>}
      <div className="eyebrow mb-2">Table actions</div>
      <div className="grid grid-cols-2 gap-2">
        {[[ArrowLeftRight, 'Move table'], [Combine, 'Merge tables'], [Split, 'Split bill'], [BellRing, 'Call captain'], [QrCode, 'Show QR to guest'], [Sparkles, 'Suggest dessert']].map(([I, l]) => {
          const Icon = I as typeof Combine
          return <button key={l as string} onClick={() => toast(`${l} — ${t.name}`)} className="btn btn-outline justify-start"><Icon size={15} />{l as string}</button>
        })}
      </div>
    </Drawer>
  )
}
