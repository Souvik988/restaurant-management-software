import { useEffect, useMemo, useState } from 'react'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { AlertTriangle, Bike, Camera, Check, CheckCircle2, ChefHat, Clock, Gauge, IndianRupee, MapPin, Phone, Search, ShieldAlert, Thermometer, Timer, Undo2, Wallet, X, Zap, Pause, Play, Plus, Users, Map as MapIcon, Star, TrendingUp, Soup, Calendar } from 'lucide-react'
import { Advisor, Badge, Bars, Card, CountUp, Drawer, Field, KV, PageHeader, Segmented, SearchBox, Stat, Status, Toggle, art, toast, Confetti } from '@/components/ui'
import { C, Tip, axisProps, gridProps } from '@/components/charts'
import { onlineOrders, menu, type OnlineOrder } from '@/data/mock'
import { refunds as seedRefunds, riders, zones, funnel, tiffinPlans, type Refund, type Zone } from '@/data/more'
import { PlatformMark } from '@/pages/Online'
import { act, live, orderStatus, reload } from '@/lib/actions'
import { useSession } from '@/lib/session'
import { cn, compact, rupee } from '@/lib/utils'

/* ═════════════ Online orders hub ═════════════ */
const LANES: { k: OnlineOrder['status'][]; label: string; fill: string }[] = [
  { k: ['new'], label: 'New · accept', fill: 'bg-brand-500 text-white' },
  { k: ['accepted', 'preparing'], label: 'In the kitchen', fill: 'bg-haldi-400' },
  { k: ['ready'], label: 'Ready · waiting rider', fill: 'bg-sky2-300' },
  { k: ['picked'], label: 'Out for delivery', fill: 'bg-leaf-300' },
]
export function OnlineHub() {
  const { outletId } = useSession()
  const sync = (id: string, to: string) => { const real = (list.find((o) => o.id === id) as any)?._id; if (live() && real) act(() => orderStatus(real, to), () => reload(outletId!, 'online')) }
  const [list, setList] = useState(onlineOrders)
  const [plat, setPlat] = useState('All')
  const [busy, setBusy] = useState(false)
  const [auto, setAuto] = useState(true)
  const [prep, setPrep] = useState(18)
  const [tick, setTick] = useState(0)
  useEffect(() => { const t = setInterval(() => setTick((x) => x + 1), 1000); return () => clearInterval(t) }, [])
  const plats = ['All', 'Own App', 'Website', 'Swiggy', 'Zomato', 'ONDC', 'Magicpin']
  const shown = list.filter((o) => plat === 'All' || o.channel === plat)
  const adv = (id: string) => { const cur = list.find((o) => o.id === id)?.status; const nxt: Record<string, string> = { new: 'accepted', accepted: 'preparing', preparing: 'ready', ready: 'out_for_delivery', picked: 'completed' }; if (cur && nxt[cur]) sync(id, nxt[cur]); adv2(id) }
  const adv2 = (id: string) => setList((l) => l.map((o) => { if (o.id !== id) return o; const nx: Record<string, OnlineOrder['status']> = { new: 'accepted', accepted: 'preparing', preparing: 'ready', ready: 'picked', picked: 'delivered' }; return { ...o, status: nx[o.status] ?? o.status } }))
  const reject = (id: string) => { sync(id, 'cancelled'); setList((l) => l.map((o) => (o.id === id ? { ...o, status: 'cancelled' } : o))); toast('Order rejected · guest refunded', 'hot') }
  return (
    <div>
      <PageHeader eyebrow="All channels, one board" title="Online Orders" sticker="chotu_scooter.webp" sub="Your own app, website, Swiggy, Zomato, ONDC and Magicpin in one queue. Accept, set prep time, assign riders and throttle when the kitchen is slammed."
        actions={<>
          <div className="soft flex items-center gap-2 px-3 h-9"><Zap size={14} className="text-haldi-600" /><span className="text-[12.5px] font-semibold">Auto-accept</span><Toggle on={auto} onChange={setAuto} size="sm" /></div>
          <button onClick={() => { setBusy(!busy); toast(busy ? 'Back to normal · all channels open' : 'Busy mode: prep +10 min, Swiggy/Zomato throttled', busy ? 'ok' : 'hot') }} className={cn('btn', busy ? 'btn-primary animate-pulsedot' : 'btn-outline')}>{busy ? <Play size={15} /> : <Pause size={15} />}{busy ? 'Busy mode ON' : 'Busy mode'}</button>
        </>} />
      <div className="grid grid-cols-2 xl:grid-cols-6 gap-3 mb-5 stagger">
        <Stat fill="red" label="Waiting to accept" value={shown.filter((o) => o.status === 'new').length} hint="auto in 90s" />
        <Stat fill="gold" label="In kitchen" value={shown.filter((o) => ['accepted', 'preparing'].includes(o.status)).length} />
        <Stat fill="sky" label="Avg prep" value={`${prep}m`} hint="quoted to apps" />
        <Stat fill="leaf" label="On-time today" value="91%" delta={2.4} />
        <Stat fill="pink" label="Online sales" value={compact(list.reduce((a, o) => a + (o.status !== 'cancelled' ? o.amount : 0), 0))} delta={9.1} />
        <Stat fill="ink" label="Own app share" value="31%" delta={3.8} hint="of online" />
      </div>
      <div className="flex flex-wrap items-center gap-2 mb-4">
        {plats.map((p) => <button key={p} onClick={() => setPlat(p)} className={cn('btn btn-sm', plat === p ? 'btn-ink' : 'btn-outline')}>{p !== 'All' && <PlatformMark p={p} size={18} />}{p}<span className="opacity-60">{p === 'All' ? list.length : list.filter((o) => o.channel === p).length}</span></button>)}
        <div className="flex-1" />
        <div className="soft flex items-center gap-2 px-3 h-9 text-[12.5px]"><Timer size={14} />Prep time<input type="range" min={10} max={45} value={prep} onChange={(e) => setPrep(+e.target.value)} className="w-24 accent-brand-500" /><b>{prep}m</b></div>
      </div>
      <div className="grid md:grid-cols-2 2xl:grid-cols-4 gap-4">
        {LANES.map((lane) => {
          const items = shown.filter((o) => lane.k.includes(o.status))
          return (
            <div key={lane.label} className="card overflow-hidden flex flex-col max-h-[640px]">
              <div className={cn('px-4 py-2.5 border-b-[1.5px] border-edge flex items-center justify-between font-display font-bold text-[17px]', lane.fill)}>{lane.label}<span className="chip bg-white/80 text-[#17110E] border border-edge">{items.length}</span></div>
              <div className="p-3 space-y-3 overflow-y-auto flex-1 bg-sunken/40">
                {items.map((o, i) => {
                  const left = Math.max(0, 90 - ((tick + i * 17) % 90))
                  return (
                    <div key={o.id} className="soft bg-surface p-3 animate-drop shadow-hard border-edge/80" style={{ animationDelay: `${i * 40}ms` }}>
                      <div className="flex items-center gap-2"><PlatformMark p={o.channel} size={26} /><div className="flex-1 min-w-0"><b className="text-[13px] block truncate">{o.customer}</b><span className="text-[11px] text-faint font-mono">{o.id} · {o.placed}</span></div><b className="font-display text-[17px]">{rupee(o.amount)}</b></div>
                      <div className="flex flex-wrap gap-1 mt-2 text-[11px]"><span className="chip h-5 bg-sunken">{o.items} items</span><span className="chip h-5 bg-sunken"><MapPin size={10} />{o.area} · {o.distance}km</span><span className={cn('chip h-5', o.payment === 'COD' ? 'bg-haldi-200' : 'bg-leaf-100')}>{o.payment}</span>{o.id.endsWith('4') && <span className="chip h-5 bg-brand-500 text-white"><AlertTriangle size={10} />Request: less spicy</span>}</div>
                      {o.status === 'new' && <div className="mt-2 h-1.5 rounded-full bg-sunken overflow-hidden"><div className="h-full bg-brand-500 transition-all duration-1000" style={{ width: `${(left / 90) * 100}%` }} /></div>}
                      <div className="flex gap-1.5 mt-2.5">
                        {o.status === 'new' && <><button className="btn btn-primary btn-sm flex-1" onClick={() => { adv(o.id); toast(`Accepted · KOT printed · ${prep} min`) }}><Check size={14} />Accept · {left}s</button><button className="btn btn-outline btn-sm" onClick={() => reject(o.id)}><X size={14} /></button></>}
                        {['accepted', 'preparing'].includes(o.status) && <button className="btn btn-hot btn-sm flex-1" onClick={() => adv(o.id)}><ChefHat size={14} />{o.status === 'accepted' ? 'Start cooking' : 'Mark ready'}</button>}
                        {o.status === 'ready' && <button className="btn btn-outline btn-sm flex-1" onClick={() => { adv(o.id); toast(`Handed to ${o.rider ?? 'Sonu K.'} · PIN verified`) }}><Bike size={14} />{o.rider ?? 'Assign rider'} · handover</button>}
                        {o.status === 'picked' && <div className="flex-1 flex items-center gap-2 text-[12px]"><Bike size={14} className="text-leaf-600" /><span className="flex-1">{o.rider} · ETA {o.eta}m</span><Thermometer size={13} className="text-brand-500" /><b>68°C</b></div>}
                      </div>
                    </div>
                  )
                })}
                {!items.length && <div className="text-center text-[12.5px] text-faint py-8">Nothing here 🎉</div>}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

/* ═════════════ Refund requests ═════════════ */
export function Refunds() {
  const [list, setList] = useState<Refund[]>(seedRefunds)
  const [q, setQ] = useState('')
  const [f, setF] = useState('Requested')
  const [sel, setSel] = useState<Refund | null>(null)
  const [amt, setAmt] = useState(0)
  const [to, setTo] = useState<Refund['to']>('Wallet')
  const shown = list.filter((r) => (f === 'All' || r.status === f || (f === 'Approved' && r.status === 'Auto-approved')) && `${r.customer} ${r.order} ${r.phone}`.toLowerCase().includes(q.toLowerCase()))
  const decide = (ok: boolean) => { if (!sel) return; setList((l) => l.map((r) => (r.id === sel.id ? { ...r, status: ok ? 'Approved' : 'Rejected', amount: amt, to } : r))); toast(ok ? `${rupee(amt)} refunded to ${to === 'Wallet' ? 'wallet (instant)' : 'original method (3–5 days)'}` : 'Refund rejected · note sent to guest', ok ? 'ok' : 'hot'); setSel(null) }
  return (
    <div>
      <PageHeader eyebrow="Online" title="Refund Requests" sticker="u_heart.png" sub="Guests raise refunds from Help in the app. Approve to wallet (instant) or the original payment, with a risk score so you don't get gamed." />
      <div className="grid grid-cols-2 xl:grid-cols-5 gap-3 mb-5 stagger">
        <Stat fill="red" label="Waiting" value={list.filter((r) => r.status === 'Requested').length} hint="oldest 59m" />
        <Stat fill="gold" label="Refunded this month" value={compact(list.filter((r) => r.status !== 'Rejected' && r.status !== 'Requested').reduce((a, r) => a + r.amount, 0) * 6)} delta={-8.2} />
        <Stat fill="sky" label="Refund rate" value="1.4%" hint="of online orders" delta={-0.3} />
        <Stat fill="leaf" label="Auto-approved" value="62%" hint="under ₹150, low risk" />
        <Stat fill="pink" label="To wallet (kept)" value="71%" hint="money stays with you" />
      </div>
      <div className="grid xl:grid-cols-[1fr_340px] gap-5">
        <Card pad={false}>
          <div className="flex flex-wrap gap-2 p-4 border-b-[1.5px] border-line"><Segmented value={f} onChange={setF} options={['Requested', 'Approved', 'Rejected', 'All']} /><SearchBox value={q} onChange={setQ} placeholder="Order number, name, phone…" className="w-72" /></div>
          <table className="tbl w-full"><thead><tr><th>Request</th><th>Guest</th><th>Reason</th><th>Amount</th><th>Risk</th><th>Status</th><th></th></tr></thead>
            <tbody>{shown.map((r) => <tr key={r.id} className="cursor-pointer" onClick={() => { setSel(r); setAmt(r.amount); setTo(r.to) }}>
              <td><b className="font-mono text-[12.5px]">{r.id}</b><div className="text-[11px] text-faint">{r.order} · {r.requested}</div></td>
              <td><b>{r.customer}</b><div className="text-[11px] text-faint">{r.past} past refunds</div></td>
              <td><div className="flex items-center gap-1.5">{r.reason}{r.photo && <Camera size={13} className="text-sky2-600" />}</div><div className="text-[11px] text-faint truncate max-w-[200px]">{r.items.join(', ')}</div></td>
              <td className="num font-bold">{rupee(r.amount)}<div className="text-[11px] text-faint font-normal">of {rupee(r.orderTotal)}</div></td>
              <td><div className="flex items-center gap-1.5"><div className="w-14 h-2 rounded-full bg-sunken overflow-hidden border border-line"><div className={cn('h-full', r.risk > 60 ? 'bg-brand-500' : r.risk > 30 ? 'bg-haldi-400' : 'bg-leaf-400')} style={{ width: `${r.risk}%` }} /></div><span className="text-[11px] num">{r.risk}</span></div></td>
              <td><Status s={r.status} /></td><td>{r.status === 'Requested' && <button className="btn btn-outline btn-sm h-7">Review</button>}</td>
            </tr>)}</tbody></table>
        </Card>
        <Advisor title="Refund patterns" sub="Brain watches for abuse and root causes" items={[
          { tone: 'hot', title: '3 “item missing” on Biryani this week', body: 'All raita. Add raita to the packing checklist at the pass.', cta: 'Add check', to: '/staff/checklists' },
          { tone: 'warn', title: 'Ritika G. — 5th refund in 30 days', body: 'Auto-approve turned off for this guest. Ask for a photo next time.' },
          { tone: 'idea', title: 'Offer wallet + ₹20 bonus instead of cash', body: '71% accept it; the money stays in your business.' },
        ]} />
      </div>
      <Drawer open={!!sel} onClose={() => setSel(null)} title={`Refund ${sel?.id}`} sub={`${sel?.order} · ${sel?.channel}`} footer={<><button className="btn btn-outline" onClick={() => decide(false)}><X size={15} />Reject</button><button className="btn btn-primary" onClick={() => decide(true)}><Check size={15} />Approve {rupee(amt)}</button></>}>
        {sel && <div className="space-y-4">
          <div className="soft p-3"><b>{sel.customer}</b> <span className="text-faint text-[12px]">{sel.phone}</span><div className="text-[13px] mt-1">“{sel.reason}” — {sel.items.join(', ')}</div>{sel.photo && <img src={art('f_biryani.webp')} alt="" className="mt-2 h-28 rounded-lg border border-line" />}</div>
          <div className={cn('rounded-xl p-3 border-[1.5px] border-edge flex gap-2 text-[12.5px]', sel.risk > 60 ? 'bg-brand-100' : 'bg-leaf-100')}><ShieldAlert size={16} className="shrink-0" /><span>Risk {sel.risk}/100 · {sel.past} refunds before · delivered by rider with 97% on-time · hot-bag temp 66°C at handover.</span></div>
          <Field label={`Refund amount (max ${rupee(sel.orderTotal)})`}><input type="number" className="input" value={amt} onChange={(e) => setAmt(+e.target.value)} /></Field>
          <div className="flex gap-2">{[0.25, 0.5, 1].map((k) => <button key={k} className="btn btn-outline btn-sm" onClick={() => setAmt(Math.round(sel.orderTotal * k))}>{k * 100}%</button>)}</div>
          <Field label="Refund to"><Segmented value={to} onChange={setTo} options={['Wallet', 'Original method']} /></Field>
          <Field label="Note to guest (optional)"><textarea className="input h-20 py-2" defaultValue="Really sorry about this — we've refunded you and told the kitchen." /></Field>
        </div>}
      </Drawer>
    </div>
  )
}

/* ═════════════ Riders ═════════════ */
export function Riders() {
  const [f, setF] = useState('All')
  const shown = riders.filter((r) => f === 'All' || r.status === f)
  return (
    <div>
      <PageHeader eyebrow="Your own fleet" title="Riders" sticker="chotu_scooter.webp" sub="Approve riders, track trips, on-time and hot-bag checks, settle COD cash and pay incentives." actions={<button className="btn btn-primary"><Plus size={15} />Add rider</button>} />
      <div className="grid grid-cols-2 xl:grid-cols-5 gap-3 mb-5 stagger">
        <Stat fill="leaf" label="On delivery" value={riders.filter((r) => r.status === 'On delivery').length} /><Stat fill="sky" label="Idle & online" value={riders.filter((r) => r.status === 'Online').length} />
        <Stat fill="gold" label="Avg delivery" value="27m" delta={-6.1} hint="door to door" /><Stat fill="pink" label="COD to collect" value={compact(riders.reduce((a, r) => a + r.cod, 0))} /><Stat fill="red" label="Pending approval" value={riders.filter((r) => r.status === 'Pending approval').length} />
      </div>
      <div className="mb-4"><Segmented value={f} onChange={setF} options={['All', 'On delivery', 'Online', 'Offline', 'Pending approval']} /></div>
      <div className="grid sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4 stagger">
        {shown.map((r) => (
          <div key={r.id} className="card card-hover p-4">
            <div className="flex items-center gap-3"><span className="relative"><img src={art(r.status === 'On delivery' ? 'chotu_scooter.webp' : 'onboard_rider.webp')} alt="" className="w-14 h-14 rounded-xl object-cover border-[1.5px] border-edge bg-haldi-200" /><span className={cn('absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-surface', r.status === 'On delivery' ? 'bg-leaf-500 animate-pulseok' : r.status === 'Online' ? 'bg-sky2-400' : r.status === 'Offline' ? 'bg-faint' : 'bg-haldi-400')} /></span>
              <div className="flex-1 min-w-0"><b className="block truncate">{r.name}</b><span className="text-[11.5px] text-faint">{r.vehicle} · {r.zone}</span></div><Status s={r.status === 'On delivery' ? 'live' : r.status} /></div>
            {r.status === 'Pending approval' ? (
              <div className="mt-3 space-y-2"><div className="text-[12px] text-sub">DL, RC, Aadhaar uploaded · police verification pending</div><div className="flex gap-2"><button className="btn btn-leaf btn-sm flex-1" onClick={() => toast(`${r.name} approved`)}>Approve</button><button className="btn btn-outline btn-sm">Reject</button></div></div>
            ) : (<>
              <div className="grid grid-cols-3 gap-2 mt-3 text-center">{[['Trips', r.trips], ['On-time', `${r.onTime}%`], ['Rating', `★${r.rating}`]].map(([k, v]) => <div key={k as string} className="soft p-1.5"><div className="text-[10.5px] text-faint">{k}</div><b className="font-display text-[16px]">{v}</b></div>)}</div>
              <KV k="Earned today" v={rupee(r.earnings)} /><KV k="COD in hand" v={<span className={r.cod > 3000 ? 'text-brand-600 font-bold' : ''}>{rupee(r.cod)}</span>} />
              <div className="flex items-center gap-1.5 text-[11.5px] mt-1">{r.hotbag ? <><Thermometer size={13} className="text-leaf-600" />Hot-bag check passed</> : <><AlertTriangle size={13} className="text-brand-500" />Hot-bag photo missing</>}</div>
              <div className="flex gap-2 mt-3"><button className="btn btn-outline btn-sm flex-1"><Phone size={13} />Call</button><button className="btn btn-outline btn-sm flex-1" onClick={() => toast(`COD ${rupee(r.cod)} settled for ${r.name}`)}><Wallet size={13} />Settle COD</button></div>
            </>)}
          </div>
        ))}
      </div>
    </div>
  )
}

/* ═════════════ Coverage map ═════════════ */
export function Coverage() {
  const [radius, setRadius] = useState(6)
  const [sel, setSel] = useState<Zone>(zones[2])
  const [layer, setLayer] = useState<'Customers' | 'Orders' | 'ETA'>('Orders')
  const served = zones.filter((z) => z.km <= radius)
  const v = (z: Zone) => (layer === 'Customers' ? z.customers : layer === 'Orders' ? z.orders : z.eta)
  const mx = Math.max(...zones.map(v))
  return (
    <div>
      <PageHeader eyebrow="Online · Ola Maps ready" title="Coverage Map" sticker="u_route_pin.png" sub="Where your customers live, which pincodes you serve, delivery rings and fees, and where to grow next."
        actions={<button className="btn btn-outline" onClick={() => toast('Paste your Ola Maps key in Integrations to switch to live tiles')}><MapIcon size={15} />Connect Ola Maps</button>} />
      <div className="grid grid-cols-2 xl:grid-cols-5 gap-3 mb-5 stagger">
        <Stat fill="gold" label="Serviceable pincodes" value={served.length} hint={`of ${zones.length}`} /><Stat fill="sky" label="Customers covered" value={<CountUp value={served.reduce((a, z) => a + z.customers, 0)} />} />
        <Stat fill="leaf" label="Pincodes with customers" value={zones.filter((z) => z.customers > 200).length} /><Stat fill="pink" label="Avg delivery ETA" value={`${Math.round(served.reduce((a, z) => a + z.eta, 0) / served.length)}m`} /><Stat fill="red" label="Orders lost (out of range)" value="146" hint="last 30 days" />
      </div>
      <div className="grid xl:grid-cols-[1.5fr_1fr] gap-5">
        <Card pad={false} title="Delivery map" sub="Rings: free · ₹29 · ₹49 delivery" action={<Segmented value={layer} onChange={setLayer} options={['Customers', 'Orders', 'ETA']} />}>
          <div className="px-5 pb-5">
            <div className="relative aspect-[16/11] rounded-2xl border-[2px] border-edge overflow-hidden" style={{ background: `url(${art('map.webp')}) center/cover` }}>
              <div className="absolute inset-0 bg-[#F1E2C8]/45" />
              {[3, 6, radius].map((km, i) => <div key={i} className={cn('absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full transition-all duration-500', i === 2 ? 'border-[3px] border-brand-500 bg-brand-500/10' : 'border-2 border-dashed border-[#17110E]/50')} style={{ width: `${km * 12.8}%`, aspectRatio: '1' }} />)}
              {zones.map((z) => { const s = 14 + (v(z) / mx) * 34; const inR = z.km <= radius; return (
                <button key={z.pin} onClick={() => setSel(z)} className={cn('absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-[1.5px] border-edge grid place-items-center text-[9px] font-bold transition-all hover:scale-110', sel.pin === z.pin && 'ring-4 ring-[#17110E]/30 z-10', inR ? 'bg-haldi-400' : 'bg-white/80 text-faint')} style={{ left: `${z.x}%`, top: `${z.y}%`, width: s, height: s }} title={`${z.area} ${z.pin}`}>{s > 26 ? z.pin.slice(-3) : ''}</button>
              ) })}
              <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-full"><img src={art('logo_stamp.png')} alt="" className="w-11 h-11 drop-shadow animate-floaty" /></div>
              <div className="absolute left-3 bottom-3 soft bg-surface/95 px-3 py-2 text-[12px] w-64"><div className="flex justify-between font-bold mb-1"><span>Delivery radius</span><span>{radius} km</span></div><input type="range" min={2} max={9} step={0.5} value={radius} onChange={(e) => setRadius(+e.target.value)} className="w-full accent-brand-500" /></div>
            </div>
          </div>
        </Card>
        <div className="space-y-5">
          <Card title={`${sel.area} · ${sel.pin}`} sub={`${sel.km} km · ring ${sel.ring}`} tone={sel.km <= radius ? 'gold' : undefined}>
            <KV k="Customers" v={sel.customers.toLocaleString('en-IN')} /><KV k="Orders (30d)" v={sel.orders} /><KV k="Avg bill" v={rupee(sel.aov)} /><KV k="Delivery ETA" v={`${sel.eta} min`} /><KV k="Delivery fee" v={sel.fee ? `₹${sel.fee}` : 'Free'} /><KV k="Growth" v={<span className={sel.growth >= 0 ? 'text-leaf-600 font-bold' : 'text-brand-600 font-bold'}>{sel.growth > 0 ? '+' : ''}{sel.growth}%</span>} />
            <div className="flex items-center justify-between mt-3"><span className="text-[13px] font-semibold">Serviceable</span><Toggle on={sel.km <= radius} /></div>
          </Card>
          <Card title="Pincode breakdown" pad={false}><div className="max-h-[300px] overflow-y-auto"><table className="tbl w-full"><thead className="sticky top-0"><tr><th>Pincode</th><th>Area</th><th>km</th><th>Orders</th><th>Fee</th></tr></thead><tbody>{zones.map((z) => <tr key={z.pin} className={cn('cursor-pointer', z.km > radius && 'opacity-50')} onClick={() => setSel(z)}><td className="font-mono">{z.pin}</td><td>{z.area}</td><td className="num">{z.km}</td><td className="num">{z.orders}</td><td>{z.km > radius ? <Badge tone="gray">Off</Badge> : z.fee ? `₹${z.fee}` : <Badge tone="green">Free</Badge>}</td></tr>)}</tbody></table></div></Card>
        </div>
      </div>
    </div>
  )
}

/* ═════════════ Shop financials ═════════════ */
export function ShopFinancials() {
  const [ch, setCh] = useState('All online')
  const rows = [
    ['Own App', 2780, 612000, 0, 1.9, 3.2, 0, 8.4], ['Website', 640, 141000, 0, 1.9, 3.4, 0, 6.1], ['Swiggy', 2460, 808000, 22, 0, 0, 2.1, 4.2],
    ['Zomato', 2290, 742000, 23, 0, 0, 3.4, 4.0], ['ONDC', 380, 98000, 3, 0, 2.1, 0, 3.0], ['Magicpin', 210, 52000, 15, 0, 0, 0, 3.5],
  ] as const
  const data = rows.map(([c, o, g, com, pg, del, ads, pack]) => { const commission = g * com / 100, gst = commission * 0.18, gateway = g * pg / 100, delivery = g * del / 100, adsV = g * ads / 100, packing = g * pack / 100, food = g * 0.3; const net = g - commission - gst - gateway - delivery - adsV - packing - food; return { c, o, g, commission, gst, gateway, delivery, adsV, packing, food, net, per: net / o } })
  return (
    <div>
      <PageHeader eyebrow="Online · per channel" title="Shop Financials" sticker="u_tag.png" sub="What every online channel really pays you after commission, GST on commission, gateway fees, your own delivery, ads, packaging and food cost." actions={<Segmented value={ch} onChange={setCh} options={['All online', 'This week', 'This month']} />} />
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 mb-5 stagger">
        <Stat fill="gold" label="Online gross" value={compact(data.reduce((a, d) => a + d.g, 0))} delta={9.4} /><Stat fill="red" label="Paid to platforms" value={compact(data.reduce((a, d) => a + d.commission + d.gst + d.adsV, 0))} hint="commission + GST + ads" />
        <Stat fill="leaf" label="Left with you" value={compact(data.reduce((a, d) => a + d.net, 0))} /><Stat fill="sky" label="Own app vs Swiggy" value={`+₹${Math.round(data[0].per - data[2].per)}`} hint="more per order" />
      </div>
      <div className="grid xl:grid-cols-[1.4fr_1fr] gap-5 mb-5">
        <Card title="From ₹100 of sales, you keep…" sub="Stacked by cost layer">
          <div className="h-[320px] -ml-2"><ResponsiveContainer><BarChart data={data.map((d) => ({ c: d.c, Food: d.food / d.g * 100, Platform: (d.commission + d.gst) / d.g * 100, Ads: d.adsV / d.g * 100, Gateway: d.gateway / d.g * 100, Delivery: d.delivery / d.g * 100, Packing: d.packing / d.g * 100, Kept: d.net / d.g * 100 }))} layout="vertical"><CartesianGrid {...gridProps} horizontal={false} vertical /><XAxis type="number" {...axisProps} domain={[0, 100]} tickFormatter={(v) => `₹${v}`} /><YAxis type="category" dataKey="c" {...axisProps} width={72} /><Tooltip content={<Tip fmt={(v) => `₹${v.toFixed(1)}`} />} cursor={{ fill: 'rgb(var(--sunken))' }} />{[['Food', '#FF8A5B'], ['Platform', '#E5487F'], ['Ads', '#F7B2C4'], ['Gateway', '#8FD0DA'], ['Delivery', '#2B8FA6'], ['Packing', '#FFC93C'], ['Kept', '#3E8B3A']].map(([k, c]) => <Bar key={k} dataKey={k} stackId="a" fill={c} stroke="#17110E" strokeWidth={1} />)}</BarChart></ResponsiveContainer></div>
        </Card>
        <Card title="Per order, after everything" pad={false}><table className="tbl w-full"><thead><tr><th>Channel</th><th>Orders</th><th>Gross</th><th>Kept / order</th></tr></thead><tbody>{[...data].sort((a, b) => b.per - a.per).map((d) => <tr key={d.c}><td><div className="flex items-center gap-2"><PlatformMark p={d.c} size={24} /><b>{d.c}</b></div></td><td className="num">{d.o.toLocaleString('en-IN')}</td><td className="num">{compact(d.g)}</td><td className="font-display font-bold text-[17px] text-leaf-600">{rupee(d.per)}</td></tr>)}</tbody></table></Card>
      </div>
      <Advisor title="Grow the channel that pays best" items={[
        { tone: 'idea', title: 'Put a “Order direct, save ₹40” card in every Swiggy/Zomato bag', body: 'Converts ~6% of aggregator guests to the own app within 30 days.', impact: '+₹52K/mo' },
        { tone: 'warn', title: 'Zomato ads ROI fell to 2.1×', body: 'Pause the 9–11pm ad slot; it overlaps with organic peak.', impact: '+₹11K/mo' },
        { tone: 'ok', title: 'Own-app delivery cost is 3.2% — below a rider partner', body: 'Your fleet is cheaper up to 4.5 km. Keep long trips on Shadowfax/Porter.' },
      ]} />
    </div>
  )
}

/* ═════════════ App analytics ═════════════ */
export function AppAnalytics() {
  const days = Array.from({ length: 14 }, (_, i) => ({ d: `${i + 26 > 30 ? i - 4 : i + 26}`, app: 2800 + Math.round(Math.sin(i / 2) * 500 + i * 60), web: 900 + Math.round(Math.cos(i / 3) * 200 + i * 20), conv: +(11 + Math.sin(i) * 1.6 + i * 0.1).toFixed(1) }))
  return (
    <div>
      <PageHeader eyebrow="Online · own app + website" title="App Analytics" sticker="u_sparkle.png" sub="Sessions to paid orders, where people drop off, which screens sell, app versions and search terms nobody found." />
      <div className="grid grid-cols-2 xl:grid-cols-5 gap-3 mb-5 stagger">
        <Stat fill="gold" label="Sessions (30d)" value={<CountUp value={funnel[0].n} />} delta={14.2} /><Stat fill="sky" label="Conversion" value={`${(funnel[4].n / funnel[0].n * 100).toFixed(1)}%`} delta={1.1} />
        <Stat fill="pink" label="Cart abandonment" value={`${(100 - funnel[4].n / funnel[2].n * 100).toFixed(0)}%`} delta={-2.4} /><Stat fill="leaf" label="Installs this month" value="3,184" delta={22} /><Stat fill="ink" label="App rating" value="4.7★" hint="Play + App Store" />
      </div>
      <div className="grid xl:grid-cols-[1fr_1.3fr] gap-5 mb-5">
        <Card title="Order funnel" sub="Last 30 days">
          <div className="space-y-2">{funnel.map((f, i) => { const w = (f.n / funnel[0].n) * 100; return (
            <div key={f.step}><div className="flex justify-between text-[12.5px] mb-1"><b>{f.step}</b><span className="num">{f.n.toLocaleString('en-IN')} {i > 0 && <span className="text-faint">· {((f.n / funnel[i - 1].n) * 100).toFixed(0)}% of previous</span>}</span></div>
              <div className="h-9 rounded-xl bg-sunken border border-line overflow-hidden"><div className="h-full rounded-xl border-r-[1.5px] border-edge origin-left animate-growx" style={{ width: `${w}%`, background: ['rgb(var(--b500))', '#FF8A5B', '#FFC93C', '#9FD27F', '#3E8B3A'][i], animationDelay: `${i * 90}ms` }} /></div></div>
          ) })}</div>
          <div className="mt-4 rounded-xl block-gold p-3 text-[12.5px]"><b>Biggest leak:</b> 60% leave between “added to cart” and checkout. Showing the delivery fee earlier and a cart milestone bar recovers ~9%.</div>
        </Card>
        <Card title="Sessions & conversion" sub="App vs website, last 14 days">
          <div className="h-[300px] -ml-2"><ResponsiveContainer><ComposedChart data={days}><CartesianGrid {...gridProps} /><XAxis dataKey="d" {...axisProps} /><YAxis yAxisId="l" {...axisProps} width={44} /><YAxis yAxisId="r" orientation="right" {...axisProps} tickFormatter={(v) => `${v}%`} /><Tooltip content={<Tip fmt={(v) => (v < 50 ? `${v}%` : v.toLocaleString('en-IN'))} />} /><Bar yAxisId="l" dataKey="app" name="App" stackId="s" fill={C.green} stroke="#17110E" strokeWidth={1} /><Bar yAxisId="l" dataKey="web" name="Web" stackId="s" fill={C.gold} stroke="#17110E" strokeWidth={1} radius={[5, 5, 0, 0]} /><Line yAxisId="r" dataKey="conv" name="Conversion" stroke="#17110E" strokeWidth={2.5} dot={false} /></ComposedChart></ResponsiveContainer></div>
        </Card>
      </div>
      <div className="grid lg:grid-cols-3 gap-5">
        <Card title="Screens that sell" sub="Orders started from"><Bars rows={[['Home · Top 10 podium', 1840], ['Search', 1420], ['Friday usual (reorder)', 1210], ['Menu · Biryani', 880], ['Offers · Spin the tawa', 512], ['Push notification', 466]].map(([l, v]) => ({ label: l, value: v as number }))} /></Card>
        <Card title="Searches with no result" sub="Add these or map them to dishes">{[['momos', 214], ['paneer butter masala', 188], ['chicken 65', 131], ['thali veg', 97], ['cold coffee', 76], ['chhole kulche', 64]].map(([t, n]) => <div key={t as string} className="flex items-center gap-2 py-1.5 border-b border-dashed border-line last:border-0"><Search size={14} className="text-faint" /><span className="flex-1 text-[13px] font-medium">“{t}”</span><span className="num text-[12px] text-faint">{n}</span><button className="btn btn-ghost btn-sm h-7" onClick={() => toast(`“${t}” mapped to a menu dish`)}>Map</button></div>)}</Card>
        <Card title="App versions" sub="Force-update below 3.2">{[['3.4.1', 71, 'green'], ['3.3.0', 18, 'blue'], ['3.2.4', 8, 'amber'], ['< 3.2', 3, 'red']].map(([v, p, t]) => <div key={v as string} className="mb-2.5"><div className="flex justify-between text-[12.5px]"><b className="font-mono">{v}</b><Badge tone={t as 'green'}>{p}%</Badge></div><div className="h-2 mt-1 rounded-full bg-sunken overflow-hidden"><div className="h-full bg-brand-500" style={{ width: `${p}%` }} /></div></div>)}<div className="text-[12px] text-sub mt-2">Crash-free sessions: <b>99.6%</b></div></Card>
      </div>
    </div>
  )
}

/* ═════════════ Tiffin plans ═════════════ */
export function Tiffin() {
  const total = tiffinPlans.reduce((a, p) => a + p.subs, 0)
  return (
    <div>
      <PageHeader eyebrow="Online · subscriptions" title="Tiffin Plans" sticker="f_thali.webp" sub="Weekly meal subscriptions from the app. Guests skip or pause by 10 AM; the kitchen sees tomorrow's exact count." actions={<button className="btn btn-primary"><Plus size={15} />New plan</button>} />
      <div className="grid grid-cols-2 xl:grid-cols-5 gap-3 mb-5 stagger">
        <Stat fill="gold" label="Active subscribers" value={total} delta={12.4} /><Stat fill="leaf" label="Monthly recurring" value={compact(tiffinPlans.reduce((a, p) => a + p.subs * p.price * 4.3, 0))} delta={9.8} />
        <Stat fill="sky" label="Tomorrow's tiffins" value={Math.round(total * 0.86)} hint="after skips" /><Stat fill="pink" label="Churn" value="7.6%" delta={-1.2} /><Stat fill="red" label="Skips today" value="38" hint="by 10 AM cutoff" />
      </div>
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-5 stagger">
        {tiffinPlans.map((p) => <div key={p.name} className={cn('card card-hover p-4', `block-${p.color}`)}><Soup size={22} /><div className="font-display font-bold text-[22px] mt-1 leading-tight">{p.name}</div><div className="text-[12.5px] opacity-80">{p.meals} · ₹{p.price}/week</div><div className="grid grid-cols-3 gap-2 mt-3 text-center">{[['Subs', p.subs], ['Churn', `${p.churn}%`], ['Skip', `${p.skip}%`]].map(([k, v]) => <div key={k as string} className="rounded-lg bg-white/70 border border-edge p-1.5"><div className="text-[10px]">{k}</div><b>{v}</b></div>)}</div></div>)}
      </div>
      <div className="grid xl:grid-cols-[1.3fr_1fr] gap-5">
        <Card title="Tomorrow's production sheet" sub="Locks at 10:00 AM · auto-sent to central kitchen" pad={false}>
          <table className="tbl w-full"><thead><tr><th>Slot</th><th>Plan</th><th>Menu</th><th>Count</th><th>Packing</th></tr></thead><tbody>{[['12:30', 'Veg Office Lunch', 'Rajma chawal, salad, roti ×2', 158, 'Steel tiffin'], ['12:30', 'Student Thali', 'Dal, aloo gobi, rice, roti ×3', 121, 'Box'], ['13:00', 'Diet Protein Bowl', 'Paneer tikka bowl, quinoa', 41, 'Bowl'], ['20:00', 'Non-veg Dinner', 'Chicken curry, jeera rice, roti ×2', 83, 'Steel tiffin']].map(([s, p, m, c, k]) => <tr key={p as string}><td className="font-mono">{s}</td><td className="font-semibold">{p}</td><td className="text-[12.5px]">{m}</td><td className="font-display font-bold text-[17px]">{c}</td><td><Badge tone="gray">{k}</Badge></td></tr>)}</tbody></table>
        </Card>
        <Card title="Subscriber health">{[['Paused this week', 22, 'bg-haldi-400'], ['Renewing in 3 days', 64, 'bg-leaf-400'], ['Payment failed', 7, 'bg-brand-500'], ['Asked for menu change', 11, 'bg-sky2-300']].map(([l, n, c]) => <div key={l as string} className="flex items-center gap-3 py-2 border-b border-dashed border-line last:border-0"><span className={cn('w-3 h-3 rounded-full border border-edge', c as string)} /><span className="flex-1 text-[13px]">{l}</span><b className="font-display text-[18px]">{n}</b></div>)}<button className="btn btn-outline btn-sm mt-3" onClick={() => toast('Retry links sent on WhatsApp')}><Calendar size={13} />Send renewal reminders</button></Card>
      </div>
    </div>
  )
}

