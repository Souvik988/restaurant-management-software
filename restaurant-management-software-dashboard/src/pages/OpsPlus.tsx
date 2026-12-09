import { useEffect, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, ReferenceLine } from 'recharts'
import { AlertTriangle, Baby, BellRing, Check, CheckCircle2, ChefHat, ClipboardCheck, Hand, MessageSquare, Minus, PackageCheck, Plus, QrCode, Receipt, RefreshCcw, Send, ShieldCheck, Smartphone, Star, Timer, Truck, Users, X, Droplets, Package, Warehouse } from 'lucide-react'
import { Advisor, Badge, Card, CountUp, KV, Meter, PageHeader, Segmented, Stat, Status, Toggle, art, toast, Spark } from '@/components/ui'
import { Tip, axisProps, gridProps } from '@/components/charts'
import { ingredients, tables } from '@/data/mock'
import { countSheet, kitchenRequests, procurement, tableCalls, vendorScore, waitlist as seedWait } from '@/data/more'
import { cn, compact, rupee } from '@/lib/utils'

/* ═════════════ Host stand & waitlist ═════════════ */
export function HostStand() {
  const [list, setList] = useState(seedWait)
  const [tick, setTick] = useState(0)
  useEffect(() => { const t = setInterval(() => setTick((x) => x + 1), 6000); return () => clearInterval(t) }, [])
  const free = tables.filter((t) => t.status === 'free')
  const soon = tables.filter((t) => ['bill', 'dessert'].includes(t.status))
  return (
    <div>
      <PageHeader eyebrow="Service" title="Host Stand & Waitlist" sticker="d_charpai.png" sub="Walk-ins, quoted waits and SMS “your table is ready”. Brain predicts which table frees up next so quotes stay honest."
        actions={<button className="btn btn-primary"><Plus size={15} />Add walk-in</button>} />
      <div className="grid grid-cols-2 xl:grid-cols-5 gap-3 mb-5 stagger">
        <Stat fill="red" label="Waiting now" value={list.length} hint={`${list.reduce((a, w) => a + w.pax, 0)} guests`} /><Stat fill="gold" label="Avg quoted" value="20m" /><Stat fill="leaf" label="Quote accuracy" value="92%" hint="within 5 min" /><Stat fill="sky" label="Free tables" value={free.length} /><Stat fill="pink" label="Walk-aways today" value="3" hint="≈ ₹4,100 lost" />
      </div>
      <div className="grid xl:grid-cols-[1.3fr_1fr] gap-5">
        <Card title="Queue" sub="Oldest first · timers live" pad={false}>
          <div className="p-3 space-y-2.5">{list.map((w, i) => { const waited = w.waited + Math.floor(tick / 10); const over = waited > w.quoted; return (
            <div key={w.id} className={cn('soft p-3 flex items-center gap-3 animate-rise', over && 'border-brand-400 bg-brand-50 dark:bg-brand-900/20')}>
              <span className="w-11 h-11 rounded-xl block-gold grid place-items-center font-display font-bold text-[20px]">{i + 1}</span>
              <div className="flex-1 min-w-0"><div className="flex items-center gap-2"><b>{w.name}</b><span className="chip h-5 bg-sunken"><Users size={11} />{w.pax}</span>{w.kids && <span className="chip h-5 bg-sky2-100"><Baby size={11} />high chair</span>}</div><div className="text-[11.5px] text-faint">{w.pref} · {w.phone}</div></div>
              <div className="text-right"><div className={cn('font-display font-bold text-[20px] leading-none', over ? 'text-brand-600' : '')}>{waited}m</div><div className="text-[11px] text-faint">quoted {w.quoted}m</div></div>
              <button className="btn btn-outline btn-sm" onClick={() => toast(`SMS sent to ${w.name}: your table is ready`)}><Send size={13} />Notify</button>
              <button className="btn btn-leaf btn-sm" onClick={() => { setList((l) => l.filter((x) => x.id !== w.id)); toast(`${w.name} seated`) }}><Check size={13} />Seat</button>
            </div>
          ) })}{!list.length && <div className="py-10 text-center text-sub">No one waiting</div>}</div>
        </Card>
        <div className="space-y-5">
          <Card title="Freeing up next" sub="Predicted from course & bill status">{soon.concat(free).slice(0, 6).map((t, i) => <div key={t.id} className="flex items-center gap-3 py-2 border-b border-dashed border-line last:border-0"><span className={cn('w-10 h-10 rounded-lg grid place-items-center font-display font-bold border-[1.5px] border-edge', t.status === 'free' ? 'bg-leaf-300' : 'bg-haldi-300')}>{t.name}</span><div className="flex-1"><b className="text-[13px]">{t.seats} seats · {t.section}</b><div className="text-[11.5px] text-faint">{t.status === 'free' ? 'Free now' : `${t.status === 'bill' ? 'Bill printed' : 'On dessert'} · ~${4 + i * 3} min`}</div></div><Badge tone={t.status === 'free' ? 'green' : 'amber'}>{t.status === 'free' ? 'Now' : `${4 + i * 3}m`}</Badge></div>)}</Card>
          <Card title="Guest view" sub="Live queue link they get by SMS" className="kraft"><div className="paper rounded-xl border-[1.5px] border-edge p-4 text-center"><div className="text-[12px] font-semibold">Apna Dhaba · Park Street</div><div className="font-display font-bold text-[40px] leading-none mt-1">#2</div><div className="text-[13px]">in line · about <b>8 min</b></div><img src={art('chotu_wave.webp')} alt="" className="w-20 mx-auto mt-1 animate-floaty" /><div className="text-[11.5px] text-sub">Order starters while you wait →</div></div></Card>
        </div>
      </div>
    </div>
  )
}

/* ═════════════ Table QR & calls ═════════════ */
export function TableQR() {
  const [calls, setCalls] = useState(tableCalls)
  return (
    <div>
      <PageHeader eyebrow="Service · scan & order" title="Table QR & Calls" sticker="u_bell.png" sub="Guests scan the table QR, everyone joins one table tab from their phones, orders without waiting, calls a waiter, splits by dish and pays their share." actions={<button className="btn btn-outline"><QrCode size={15} />Print QR stands</button>} />
      <div className="grid grid-cols-2 xl:grid-cols-5 gap-3 mb-5 stagger">
        <Stat fill="red" label="Open calls" value={calls.length} /><Stat fill="gold" label="Avg response" value="1m 40s" delta={-12} /><Stat fill="sky" label="QR orders today" value="86" delta={24} /><Stat fill="leaf" label="Phones joined tabs" value="211" /><Stat fill="pink" label="QR bill uplift" value="+₹118" hint="vs captain-taken" />
      </div>
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-5">
        {calls.map((c) => (
          <div key={c.table} className={cn('card p-4 animate-popin', c.wait > 3 && 'animate-shake')}>
            <div className="flex items-center justify-between"><span className="font-display font-bold text-[34px] leading-none">{c.table}</span><span className={cn('w-11 h-11 rounded-xl border-[1.5px] border-edge grid place-items-center', c.type.includes('bill') ? 'bg-haldi-400' : c.type.includes('Water') ? 'bg-sky2-300' : c.type.includes('Order') ? 'bg-leaf-300' : 'bg-brand-500 text-white')}>{c.type.includes('bill') ? <Receipt size={19} /> : c.type.includes('Water') ? <Droplets size={19} /> : c.type.includes('Order') ? <Smartphone size={19} /> : <Hand size={19} />}</span></div>
            <b className="block mt-2">{c.type}</b><div className="text-[12px] text-faint">{c.guests} guests · {c.phones} phones joined · tab {rupee(c.tab)}</div>
            <div className={cn('mt-2 font-display font-bold text-[18px]', c.wait > 3 ? 'text-brand-600' : '')}>{c.wait.toFixed(1)} min waiting</div>
            <button className="btn btn-primary btn-sm w-full mt-3" onClick={() => { setCalls((l) => l.filter((x) => x.table !== c.table)); toast(`Rahul is going to ${c.table}`) }}><Check size={14} />On my way</button>
          </div>
        ))}
      </div>
      <div className="grid xl:grid-cols-[1fr_1.2fr] gap-5">
        <Card title="Table tab · T6" sub="4 phones · split by dish">
          {[['Riya', ['Butter Chicken', 'Butter Naan ×2'], 627], ['Kabir', ['Kosha Mangsho', 'Laccha Paratha'], 638], ['Neha', ['Dal Makhani', 'Jeera Rice'], 528], ['Arjun', ['Mango Lassi ×2'], 318]].map(([n, it, a], i) => <div key={n as string} className="flex items-center gap-3 py-2 border-b border-dashed border-line last:border-0"><span className="w-8 h-8 rounded-full block-gold grid place-items-center text-[12px] font-bold">{(n as string)[0]}</span><div className="flex-1"><b className="text-[13px]">{n as string}</b><div className="text-[11.5px] text-faint">{(it as string[]).join(', ')}</div></div><b className="num">{rupee(a as number)}</b>{i < 2 ? <Badge tone="green">Paid UPI</Badge> : <Badge tone="amber">Due</Badge>}</div>)}
          <KV strong k="Table total" v={rupee(2111)} />
        </Card>
        <Card title="QR settings">
          {[['Guests can order without a waiter', true], ['Show live kitchen status on phones', true], ['Allow split by dish and pay own share', true], ['Require captain to confirm first order', false], ['Call waiter / water / bill buttons', true], ['Upsell prompts (Brain pairings)', true]].map(([l, on]) => <div key={l as string} className="flex items-center justify-between py-2 border-b border-dashed border-line last:border-0 text-[13px]"><span>{l as string}</span><Toggle on={on as boolean} size="sm" /></div>)}
        </Card>
      </div>
    </div>
  )
}

/* ═════════════ Kitchen requests ═════════════ */
export function KitchenRequests() {
  const [f, setF] = useState('All')
  const shown = kitchenRequests.filter((k) => f === 'All' || k.status === f)
  const tone = (s: string) => (s === 'Honoured' ? 'bg-leaf-300' : s === 'Missed' ? 'bg-brand-500 text-white' : s === 'Flagged' ? 'bg-plum-200' : 'bg-haldi-400')
  return (
    <div>
      <PageHeader eyebrow="Service · the Apna Dhaba promise" title="Kitchen Requests" sticker="chotu_cook.webp" sub="Every “less spicy”, allergy and Jain request from the app, POS and aggregators, tracked from order to the guest's “did we honour it?” rating." />
      <div className="grid grid-cols-2 xl:grid-cols-5 gap-3 mb-5 stagger">
        <Stat fill="leaf" label="Honoured rate" value="94%" delta={3.1} /><Stat fill="gold" label="Requests today" value="57" /><Stat fill="pink" label="Allergy flags" value="6" hint="all chef-confirmed" /><Stat fill="red" label="Missed this week" value="4" /><Stat fill="sky" label="Reorder lift" value="1.6×" hint="when honoured" />
      </div>
      <div className="mb-4"><Segmented value={f} onChange={setF} options={['All', 'Cooking', 'Flagged', 'Honoured', 'Missed']} /></div>
      <div className="grid xl:grid-cols-[1.5fr_1fr] gap-5">
        <Card pad={false}><table className="tbl w-full"><thead><tr><th>Order</th><th>Dish</th><th>Request</th><th>Station</th><th>Status</th><th>Guest check</th></tr></thead><tbody>{shown.map((k) => <tr key={k.id}><td><b className="font-mono text-[12.5px]">{k.order}</b><div className="text-[11px] text-faint">{k.who} · {k.channel}</div></td><td className="font-semibold">{k.item}</td><td><span className={cn('chip h-auto py-1 border border-edge', /allergy|Jain/i.test(k.req) ? 'bg-brand-500 text-white' : 'bg-haldi-200')}>{/allergy/i.test(k.req) && <AlertTriangle size={11} />}{k.req}</span></td><td>{k.station}</td><td><span className={cn('chip border border-edge', tone(k.status))}>{k.status}</span></td><td className="text-[12.5px]">{k.verified}</td></tr>)}</tbody></table></Card>
        <Advisor title="Why requests get missed" items={[{ tone: 'hot', title: '3 of 4 misses were at the Curry station after 21:00', body: 'Requests printed in small text. Switch KDS to show requests as a red banner.', cta: 'Fix KDS', to: '/devices' }, { tone: 'idea', title: 'Add “no egg” as a button on Biryani', body: 'Typed 41 times this month; buttons are never missed.' }, { tone: 'ok', title: 'Allergy flow worked 100% this week', body: 'Chef must tap “allergy checked” before bump.' }]} />
      </div>
    </div>
  )
}

/* ═════════════ Speed of service ═════════════ */
export function Speed() {
  const hrs = Array.from({ length: 12 }, (_, i) => ({ h: `${i + 12 > 12 ? i : 12}${i + 12 >= 12 ? 'p' : 'a'}`.replace(/^0p/, '12p'), kot: Math.round(9 + Math.max(0, Math.sin((i - 1) / 2)) * 4 + (i > 7 ? 6 : 0)), turn: 48 + Math.round(Math.sin(i / 2) * 8 + (i > 7 ? 14 : 0)) }))
  const stations = [['Tandoor', 13.4, 12], ['Curry', 15.8, 14], ['Wok', 8.9, 10], ['Grill', 11.2, 12], ['Cold', 3.1, 4], ['Bar', 4.4, 5], ['Pastry', 2.6, 3]] as const
  return (
    <div>
      <PageHeader eyebrow="Service" title="Speed of Service" sticker="u_flame.png" sub="Order-to-table, KOT times by station and hour, table turns, and exactly where minutes are lost." />
      <div className="grid grid-cols-2 xl:grid-cols-5 gap-3 mb-5 stagger">
        <Stat fill="gold" label="Avg KOT time" value="11m 40s" delta={-4.2} hint="target 12m" /><Stat fill="red" label="Tickets over 18 min" value="7%" delta={1.4} /><Stat fill="sky" label="Order → first bite" value="14m" /><Stat fill="leaf" label="Table turn" value="58m" delta={-3} /><Stat fill="pink" label="Bill → paid" value="4m 10s" />
      </div>
      <div className="grid xl:grid-cols-[1.4fr_1fr] gap-5 mb-5">
        <Card title="KOT minutes by hour" sub="Red line = 18 min promise"><div className="h-[280px] -ml-2"><ResponsiveContainer><BarChart data={hrs}><CartesianGrid {...gridProps} /><XAxis dataKey="h" {...axisProps} /><YAxis {...axisProps} width={30} /><Tooltip content={<Tip fmt={(v) => `${v} min`} />} cursor={{ fill: 'rgb(var(--sunken))' }} /><ReferenceLine y={18} stroke="rgb(var(--b500))" strokeWidth={2} strokeDasharray="5 4" /><Bar dataKey="kot" name="KOT time" radius={[6, 6, 0, 0]} stroke="#17110E" strokeWidth={1.5}>{hrs.map((h, i) => <Cell key={i} fill={h.kot > 15 ? '#FF8A5B' : '#FFC93C'} />)}</Bar></BarChart></ResponsiveContainer></div></Card>
        <Card title="By station" sub="Actual vs target minutes">{stations.map(([s, a, t]) => <div key={s} className="mb-3"><div className="flex justify-between text-[12.5px]"><b>{s}</b><span className={cn('num font-bold', a > t ? 'text-brand-600' : 'text-leaf-600')}>{a}m <span className="text-faint font-normal">/ {t}m</span></span></div><div className="relative h-3 mt-1 rounded-full bg-sunken border border-line overflow-hidden"><div className={cn('h-full origin-left animate-growx', a > t ? 'bg-brand-500' : 'bg-leaf-500')} style={{ width: `${(a / 20) * 100}%` }} /><div className="absolute top-0 bottom-0 w-[2px] bg-[#17110E]" style={{ left: `${(t / 20) * 100}%` }} /></div></div>)}</Card>
      </div>
      <Advisor title="Where minutes are lost" items={[{ tone: 'hot', title: 'Curry station 1.8 min over target after 20:00', body: 'Makhani base runs out at ~20:40 and is re-made mid-rush. Pre-batch 2 L more at 18:30.', impact: '−2.1 min' }, { tone: 'warn', title: 'Naan waits 3 min for the curry it goes with', body: 'Turn on “fire together” so tandoor starts naan 4 min after the curry.', impact: '−1.4 min' }, { tone: 'idea', title: 'Bills take 4 min to pay at window tables', body: 'Put pay-at-table QR on the bill folder.', impact: '+6 covers/night' }]} />
    </div>
  )
}

/* ═════════════ Procurement ═════════════ */
export function Procurement() {
  const [tab, setTab] = useState('Purchases')
  return (
    <div>
      <PageHeader eyebrow="Supply · HQ buying" title="Procurement" sticker="d_truck.png" sub="Outlet requests roll up into one bulk purchase. Receive at the central store, reserve for B2B, send to stores, and reconcile every gram against the bill." actions={<><button className="btn btn-outline"><Plus size={15} />New request</button><button className="btn btn-primary"><Truck size={15} />Bulk purchase</button></>} />
      <div className="grid grid-cols-2 xl:grid-cols-5 gap-3 mb-5 stagger">
        <Stat fill="gold" label="Bought this month" value="₹18.4L" delta={6.2} /><Stat fill="sky" label="Open requests" value="9" hint="from 4 outlets" /><Stat fill="leaf" label="Saved by bulk buying" value="₹1.26L" hint="vs outlet prices" /><Stat fill="pink" label="In central store" value="₹3.2L" /><Stat fill="red" label="Price above average" value="2 items" />
      </div>
      <div className="mb-4"><Segmented value={tab} onChange={setTab} options={['Purchases', 'Price board', 'Reconciliation']} /></div>
      {tab === 'Purchases' && <Card pad={false}><table className="tbl w-full"><thead><tr><th>ID</th><th>Item</th><th>Qty</th><th>Vendor</th><th>Price</th><th>Reserved</th><th>Sent to stores</th><th>Left</th><th>Status</th><th></th></tr></thead><tbody>{procurement.map((p) => <tr key={p.id}><td className="font-mono text-[12px]">{p.id}</td><td className="font-semibold">{p.item}</td><td className="num">{p.qty} {p.unit}</td><td>{p.vendor}</td><td><span className="num font-bold">₹{p.price}</span> <span className={cn('text-[11px] font-bold', p.price > p.avg ? 'text-brand-600' : 'text-leaf-600')}>{p.price > p.avg ? '▲' : '▼'}{Math.abs(((p.price / p.avg) - 1) * 100).toFixed(1)}%</span></td><td className="num">{p.reserved}</td><td><div className="flex items-center gap-2"><div className="w-20 h-2 rounded-full bg-sunken overflow-hidden border border-line"><div className="h-full bg-leaf-500" style={{ width: `${(p.sent / p.qty) * 100}%` }} /></div><span className="num text-[12px]">{p.sent}</span></div></td><td className="num">{p.left}</td><td><Status s={p.status === 'Received' ? 'received' : p.status === 'Requested' ? 'pending' : p.status} /></td><td><button className="btn btn-outline btn-sm h-7" onClick={() => toast(`${p.item}: sent to 4 stores · transfer notes printed`)}><Send size={12} />Send</button></td></tr>)}</tbody></table></Card>}
      {tab === 'Price board' && <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">{procurement.map((p, i) => <div key={p.id} className="card p-4"><div className="flex justify-between"><b>{p.item}</b><Badge tone={p.price > p.avg ? 'red' : 'green'}>{p.price > p.avg ? 'Above avg' : 'Good price'}</Badge></div><div className="flex items-end justify-between mt-2"><div><div className="font-display font-bold text-[28px]">₹{p.price}<span className="text-[12px] text-faint">/{p.unit}</span></div><div className="text-[12px] text-faint">avg paid ₹{p.avg} · {p.vendor}</div></div><Spark data={[p.avg * 0.96, p.avg, p.avg * 1.02, p.avg * 0.99, p.avg * 1.01, p.price].map((x) => x + i)} color={p.price > p.avg ? 'rgb(var(--b500))' : '#3E8B3A'} /></div></div>)}</div>}
      {tab === 'Reconciliation' && <Card pad={false}><table className="tbl w-full"><thead><tr><th>Item</th><th>Billed</th><th>Received</th><th>Damaged</th><th>Sent</th><th>In store</th><th>Gap</th></tr></thead><tbody>{procurement.map((p, i) => { const dmg = i % 3 === 0 ? 1.5 : 0; const gap = +(p.qty - dmg - p.sent - p.left - p.reserved).toFixed(1); return <tr key={p.id}><td className="font-semibold">{p.item}</td><td className="num">{p.qty}</td><td className="num">{p.qty - dmg}</td><td className="num">{dmg || '—'}</td><td className="num">{p.sent}</td><td className="num">{p.left + p.reserved}</td><td>{gap === 0 ? <Badge tone="green">0 ✓</Badge> : <Badge tone="red">{gap} {p.unit}</Badge>}</td></tr> })}</tbody></table></Card>}
    </div>
  )
}

/* ═════════════ Stock count ═════════════ */
export function StockCount() {
  const [rows, setRows] = useState(countSheet)
  const loss = rows.reduce((a, r) => a + Math.min(0, r.value), 0)
  return (
    <div>
      <PageHeader eyebrow="Supply" title="Stock Count" sticker="d_pressure_cooker.png" sub="Physical counts on a tablet, compared to what the system expected from sales and recipes. Big gaps mean waste, theft or wrong portions." actions={<button className="btn btn-primary" onClick={() => toast('Count posted · stock adjusted · variance report sent')}><ClipboardCheck size={15} />Post count</button>} />
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 mb-5 stagger">
        <Stat fill="gold" label="Items counted" value={`${rows.length}/${rows.length}`} /><Stat fill="red" label="Variance value" value={rupee(Math.abs(loss))} hint="short vs expected" /><Stat fill="sky" label="Accuracy" value={`${(100 - Math.abs(loss) / 4200).toFixed(1)}%`} /><Stat fill="leaf" label="Last full count" value="7 days" />
      </div>
      <Card pad={false}><table className="tbl w-full"><thead><tr><th>Item</th><th>Location</th><th>Expected</th><th>Counted</th><th>Variance</th><th>Value</th><th>Flag</th></tr></thead>
        <tbody>{rows.map((r) => { const pct = (r.variance / r.expected) * 100; return <tr key={r.id}><td className="font-semibold">{r.name}</td><td className="text-sub">{r.location}</td><td className="num">{r.expected} {r.unit}</td><td><div className="flex items-center gap-1"><button className="btn btn-ghost btn-icon h-7 w-7" onClick={() => setRows((l) => l.map((x) => (x.id === r.id ? { ...x, counted: +(x.counted - 0.5).toFixed(1), variance: +(x.counted - 0.5 - x.expected).toFixed(1), value: Math.round((x.counted - 0.5 - x.expected) * x.cost) } : x)))}><Minus size={12} /></button><b className="num w-12 text-center">{r.counted}</b><button className="btn btn-ghost btn-icon h-7 w-7" onClick={() => setRows((l) => l.map((x) => (x.id === r.id ? { ...x, counted: +(x.counted + 0.5).toFixed(1), variance: +(x.counted + 0.5 - x.expected).toFixed(1), value: Math.round((x.counted + 0.5 - x.expected) * x.cost) } : x)))}><Plus size={12} /></button></div></td><td className={cn('num font-bold', r.variance < 0 ? 'text-brand-600' : 'text-leaf-600')}>{r.variance > 0 ? '+' : ''}{r.variance} ({pct.toFixed(0)}%)</td><td className="num">{rupee(r.value)}</td><td>{Math.abs(pct) > 6 ? <Badge tone="red">Check</Badge> : <Badge tone="green">OK</Badge>}</td></tr> })}</tbody></table></Card>
    </div>
  )
}

/* ═════════════ Auto-reorder ═════════════ */
export function AutoReorder() {
  const sug = ingredients.map((g) => { const days = g.stock / Math.max(0.1, g.usage); const qty = Math.max(0, Math.ceil(g.par * 1.1 - g.stock)); return { ...g, days, qty, cost: qty * g.cost } }).sort((a, b) => a.days - b.days)
  const [pick, setPick] = useState<string[]>(sug.filter((s) => s.days < 2).map((s) => s.id))
  const bySup = Object.entries(sug.filter((s) => pick.includes(s.id)).reduce<Record<string, number>>((a, s) => ({ ...a, [s.supplier]: (a[s.supplier] ?? 0) + s.cost }), {}))
  return (
    <div>
      <PageHeader eyebrow="Supply" title="Auto-Reorder" sticker="d_truck.png" sub="Par levels from the forecast, days of cover from real usage, and one-tap purchase orders grouped by vendor." />
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 mb-5 stagger">
        <Stat fill="red" label="Run out within 48h" value={sug.filter((s) => s.days < 2).length} /><Stat fill="gold" label="Suggested order value" value={compact(sug.filter((s) => pick.includes(s.id)).reduce((a, s) => a + s.cost, 0))} /><Stat fill="sky" label="Vendors" value={bySup.length} /><Stat fill="leaf" label="Stock-outs this month" value="2" delta={-60} />
      </div>
      <div className="grid xl:grid-cols-[1.6fr_1fr] gap-5">
        <Card pad={false}><table className="tbl w-full"><thead><tr><th></th><th>Ingredient</th><th>In stock</th><th>Days of cover</th><th>Par</th><th>Order</th><th>Value</th><th>Vendor</th></tr></thead><tbody>{sug.map((s) => <tr key={s.id} className="cursor-pointer" onClick={() => setPick((p) => (p.includes(s.id) ? p.filter((x) => x !== s.id) : [...p, s.id]))}><td><span className={cn('w-5 h-5 rounded-md border-[1.5px] border-edge grid place-items-center', pick.includes(s.id) ? 'bg-brand-500 text-white' : 'bg-surface')}>{pick.includes(s.id) && <Check size={12} />}</span></td><td className="font-semibold">{s.name}</td><td className="num">{s.stock} {s.unit}</td><td><div className="flex items-center gap-2"><div className="w-16 h-2 rounded-full bg-sunken overflow-hidden border border-line"><div className={cn('h-full', s.days < 2 ? 'bg-brand-500' : s.days < 4 ? 'bg-haldi-400' : 'bg-leaf-500')} style={{ width: `${Math.min(100, s.days * 14)}%` }} /></div><b className={cn('num text-[12.5px]', s.days < 2 && 'text-brand-600')}>{s.days.toFixed(1)}d</b></div></td><td className="num">{s.par}</td><td className="num font-bold">{s.qty} {s.unit}</td><td className="num">{rupee(s.cost)}</td><td className="text-[12.5px]">{s.supplier}</td></tr>)}</tbody></table></Card>
        <Card title="Purchase orders to send" tone="gold">{bySup.map(([s, v]) => <div key={s} className="flex items-center gap-3 py-2 border-b border-dashed border-line last:border-0"><Package size={16} /><span className="flex-1 text-[13px] font-semibold">{s}</span><b className="num">{rupee(v)}</b></div>)}<button className="btn btn-primary w-full mt-4" onClick={() => toast(`${bySup.length} POs sent on WhatsApp to vendors`)}><Send size={15} />Send {bySup.length} POs</button><div className="text-[12px] text-sub mt-2">Delivery slots booked for tomorrow 7–9 AM. GRN auto-posts when the store scans the invoice.</div></Card>
      </div>
    </div>
  )
}

/* ═════════════ Vendor scorecard ═════════════ */
export function VendorScore() {
  return (
    <div>
      <PageHeader eyebrow="Supply" title="Vendor Scorecard" sticker="d_onion.png" sub="Every supplier rated on price, on-time delivery, quality rejections and fill rate, so you know who to keep and who to renegotiate." />
      <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4 stagger">
        {vendorScore.map((v) => { const score = Math.round((v.quality + v.price + v.fill + v.onTime) / 4); return (
          <div key={v.id} className="card card-hover p-4">
            <div className="flex items-center gap-3"><Meter value={score} size={62} color={score > 85 ? '#3E8B3A' : score > 75 ? '#E8A33D' : 'rgb(var(--b500))'} /><div className="flex-1 min-w-0"><b className="block truncate text-[15px]">{v.name}</b><span className="text-[12px] text-faint">{v.cat} · lead {v.leadDays}d</span></div><Badge tone={score > 85 ? 'green' : score > 75 ? 'amber' : 'red'}>{score > 85 ? 'Keep' : score > 75 ? 'Watch' : 'Renegotiate'}</Badge></div>
            <div className="grid grid-cols-4 gap-1.5 mt-3 text-center">{[['Price', v.price], ['On-time', v.onTime], ['Quality', v.quality], ['Fill', v.fill]].map(([k, x]) => <div key={k as string} className="soft p-1.5"><div className="text-[10px] text-faint">{k}</div><b className="text-[14px]">{x}</b></div>)}</div>
            <KV k="Spend this quarter" v={compact(v.spend)} /><KV k="Returns" v={`${v.returns}%`} /><KV k="Outstanding" v={rupee(v.outstanding)} />
            <div className="flex items-center justify-between mt-1"><span className="text-[11.5px] text-faint">Price index (8 weeks)</span><Spark data={v.trend} color="rgb(var(--b500))" w={110} h={28} /></div>
          </div>
        ) })}
      </div>
    </div>
  )
}

