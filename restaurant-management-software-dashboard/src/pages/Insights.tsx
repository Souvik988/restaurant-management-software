import { Fragment, useState } from 'react'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, ComposedChart } from 'recharts'
import { Download, Calendar, Plus, Clock3, Fingerprint, IndianRupee, Star, Check, X, Sparkles, FileBarChart, Search, CloudRain, PartyPopper, TrendingUp, ChefHat, Users, ShieldCheck, Mail } from 'lucide-react'
import { PageHeader, Card, Badge, Status, Segmented, Stat, Avatar, Toggle, SearchBox, toast } from '@/components/ui'
import { Tip, axisProps, gridProps, C, Legend } from '@/components/charts'
import { staff, daily, hourly, menu, outlets } from '@/data/mock'
import { cn, rupee, compact, num } from '@/lib/utils'

/* ═════════════════════════ Staff & Shifts ═════════════════════════ */
const week = ['Mon 8', 'Tue 9', 'Wed 10', 'Thu 11', 'Fri 12', 'Sat 13', 'Sun 14']
export function Staff() {
  const [tab, setTab] = useState('Today')
  return (
    <div>
      <PageHeader eyebrow="People" title="Staff & Shifts" sub="Roster, biometric/app attendance, captain performance, tips, leave and payroll — linked to sales so labour cost stays in check."
        actions={<><button className="btn btn-outline"><Calendar size={15} />Publish roster</button><button className="btn btn-primary"><Plus size={15} />Add staff</button></>}>
        <Segmented value={tab} onChange={setTab} options={['Today', 'Roster', 'Performance', 'Payroll']} />
      </PageHeader>
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-5"><Stat label="On shift" value="14" hint="of 18 rostered" /><Stat label="Labour cost (today)" value="17.2%" delta={-0.8} tone="saffron" /><Stat label="Late arrivals" value="1" tone="chili" /><Stat label="Sales / labour hr" value="₹2,140" tone="plum" delta={5.4} /><Stat label="Tips pool" value="₹6,420" tone="sky" /></div>

      {tab === 'Today' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">{staff.map((s) => (
          <div key={s.id} className="card p-4 flex gap-3.5">
            <Avatar name={s.name} size={44} />
            <div className="flex-1 min-w-0"><div className="flex items-center justify-between gap-2"><span className="font-semibold text-[13.5px] truncate">{s.name}</span><Status s={s.status} /></div><div className="text-[12px] text-faint">{s.role}</div>
              <div className="flex items-center gap-3 mt-2.5 text-[12px] text-sub"><span className="flex items-center gap-1"><Clock3 size={12} />{s.shift}</span><span className="flex items-center gap-1"><Fingerprint size={12} />{s.status.startsWith('Off') ? '—' : 'Punched 15:58'}</span></div>
              {s.sales > 0 && <div className="mt-2 text-[12px]">Sales today <b className="num">{rupee(s.sales)}</b> · <Star size={11} className="inline fill-saffron-400 text-saffron-400" /> {s.rating}</div>}
            </div>
          </div>
        ))}</div>
      )}

      {tab === 'Roster' && (
        <Card pad={false}>
          <div className="overflow-x-auto"><table className="tbl w-full"><thead><tr><th>Staff</th>{week.map((d) => <th key={d} className="!text-center">{d}</th>)}<th className="!text-right">Hours</th></tr></thead>
            <tbody>{staff.map((s, i) => <tr key={s.id}><td><div className="font-medium">{s.name}</div><div className="text-[11.5px] text-faint">{s.role}</div></td>{week.map((d, j) => { const off = (i + j) % 6 === 0; const sh = ['M', 'E', 'F', 'E', 'M', 'F', 'E'][(i + j) % 7]; return <td key={d} className="!px-1.5 text-center">{off ? <span className="chip bg-sunken text-faint">Off</span> : <span className={cn('chip', sh === 'M' ? 'bg-sky2-50 text-sky2-600 dark:bg-sky2-600/20' : sh === 'E' ? 'bg-plum-50 text-plum-600 dark:bg-plum-600/20' : 'bg-brand-50 text-brand-700 dark:bg-brand-900/40 dark:text-brand-200')}>{sh === 'M' ? '09–17' : sh === 'E' ? '16–00' : '11–23'}</span>}</td> })}<td className="text-right num font-semibold">{s.hours}h</td></tr>)}</tbody></table></div>
        </Card>
      )}

      {tab === 'Performance' && (
        <Card pad={false} title="Captain & steward leaderboard" sub="This month">
          <table className="tbl w-full"><thead><tr><th>#</th><th>Name</th><th className="!text-right">Sales</th><th className="!text-right">Bills</th><th className="!text-right">Avg bill</th><th className="!text-right">Upsell rate</th><th className="!text-right">Voids</th><th className="!text-right">Rating</th></tr></thead>
            <tbody>{staff.filter((s) => s.sales).sort((a, b) => b.sales - a.sales).map((s, i) => <tr key={s.id}><td><span className={cn('w-6 h-6 rounded-md grid place-items-center text-[11px] font-bold', i === 0 ? 'bg-saffron-100 text-saffron-700' : 'bg-sunken text-sub')}>{i + 1}</span></td><td><div className="flex items-center gap-2"><Avatar name={s.name} size={28} /><span className="font-medium">{s.name}</span></div></td><td className="text-right num font-semibold">{rupee(s.sales * 24)}</td><td className="text-right num">{Math.round(s.sales / 41)}</td><td className="text-right num">{rupee(1680 + i * 73)}</td><td className="text-right num">{[34, 29, 22, 19, 17][i]}%</td><td className={cn('text-right num', i === 1 && 'text-chili-600 font-semibold')}>{[1, 6, 2, 0, 1][i]}</td><td className="text-right num">{s.rating}★</td></tr>)}</tbody></table>
        </Card>
      )}

      {tab === 'Payroll' && (
        <Card pad={false} title="November payroll" sub="Attendance-linked · PF/ESI computed · ready for bank upload" action={<button className="btn btn-primary btn-sm"><Download size={13} />Bank file</button>}>
          <table className="tbl w-full"><thead><tr><th>Staff</th><th className="!text-right">Days</th><th className="!text-right">OT hrs</th><th className="!text-right">Gross</th><th className="!text-right">Tips share</th><th className="!text-right">PF + ESI</th><th className="!text-right">Advance</th><th className="!text-right">Net pay</th></tr></thead>
            <tbody>{staff.map((s, i) => { const tips = s.sales ? 1800 + i * 90 : 600; const pf = Math.round(s.pay * 0.12 + s.pay * 0.0075); const adv = i % 4 === 0 ? 2000 : 0; return <tr key={s.id}><td className="font-medium">{s.name}</td><td className="text-right num">{26 - (i % 3)}</td><td className="text-right num">{(i * 3) % 11}</td><td className="text-right num">{rupee(s.pay)}</td><td className="text-right num">{rupee(tips)}</td><td className="text-right num text-sub">−{rupee(pf)}</td><td className="text-right num text-sub">{adv ? `−${rupee(adv)}` : '—'}</td><td className="text-right num font-semibold">{rupee(s.pay + tips - pf - adv)}</td></tr> })}</tbody></table>
        </Card>
      )}
    </div>
  )
}

/* ═════════════════════════ Roles & Access ═════════════════════════ */
const perms = ['Take orders', 'Apply discount', 'Void after KOT', 'Reprint bill', 'Settle / refund', 'Edit menu & prices', 'View reports', 'Manage inventory', 'Approve POs', 'Close day', 'Manage staff', 'Access all outlets']
const roles: [string, number, boolean[]][] = [
  ['Owner / Super admin', 1, perms.map(() => true)],
  ['Outlet manager', 4, [true, true, true, true, true, true, true, true, true, true, true, false]],
  ['Cashier', 6, [true, true, false, true, true, false, false, false, false, false, false, false]],
  ['Captain', 9, [true, false, false, false, false, false, false, false, false, false, false, false]],
  ['Chef / Kitchen', 11, [false, false, false, false, false, false, false, true, false, false, false, false]],
  ['Store keeper', 3, [false, false, false, false, false, false, false, true, false, false, false, false]],
  ['Accountant', 1, [false, false, false, false, false, false, true, false, true, true, false, true]],
]
export function Roles() {
  return (
    <div>
      <PageHeader eyebrow="People" title="Roles & Access" sub="Fine-grained rights to stop pilferage: every discount, void and reprint needs the right role — or a manager PIN — and is logged." actions={<button className="btn btn-primary"><Plus size={15} />New role</button>} />
      <Card pad={false}>
        <div className="overflow-x-auto"><table className="tbl w-full"><thead><tr><th>Role</th>{perms.map((p) => <th key={p} className="!text-center !normal-case !tracking-normal !text-[11px] max-w-[80px] !whitespace-normal leading-tight">{p}</th>)}</tr></thead>
          <tbody>{roles.map(([r, n, ps]) => <tr key={r}><td><div className="font-medium flex items-center gap-2"><ShieldCheck size={14} className="text-brand-600" />{r}</div><div className="text-[11.5px] text-faint">{n} people</div></td>{ps.map((on, i) => <td key={i} className="text-center">{on ? <span className="inline-grid place-items-center w-6 h-6 rounded-md bg-brand-50 text-brand-700 dark:bg-brand-900/40 dark:text-brand-200"><Check size={14} /></span> : <span className="inline-grid place-items-center w-6 h-6 rounded-md text-line"><X size={14} /></span>}</td>)}</tr>)}</tbody></table></div>
      </Card>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-5">
        {[['Manager PIN override', 'Discounts above 10% and voids after KOT need a manager PIN on the POS.'], ['Two-step for refunds', 'Refunds above ₹1,000 need owner approval on the app.'], ['Login by device', 'Staff can only sign in on registered outlet devices.']].map(([t, d]) => <Card key={t} title={t} action={<Toggle on />}><p className="text-[12.5px] text-sub">{d}</p></Card>)}
      </div>
    </div>
  )
}

/* ═════════════════════════ Analytics ═════════════════════════ */
const heat = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d, i) => ({ d, v: Array.from({ length: 14 }, (_, h) => { const hr = h + 10; const peak = Math.exp(-((hr - 13.5) ** 2) / 2.5) + Math.exp(-((hr - 20.5) ** 2) / 3) * 1.3; return Math.round(peak * (i >= 4 ? 1.4 : 1) * 60 + ((i * 7 + h * 3) % 9)) }) }))
export function Analytics() {
  const [range, setRange] = useState('30 days')
  return (
    <div>
      <PageHeader eyebrow="Insights" title="Analytics" sub="Sales, guests, menu, channels and operations — sliced by outlet, day-part and channel." actions={<><Segmented value={range} onChange={setRange} options={['7 days', '30 days', '90 days', 'Custom']} /><button className="btn btn-outline"><Download size={15} />Export</button></>} />
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-4 mb-5 stagger">
        <Stat label="Net sales" value={compact(daily.reduce((a, d) => a + d.sales, 0))} delta={11.2} spark={daily.map((d) => d.sales)} />
        <Stat label="Orders" value={num(daily.reduce((a, d) => a + d.orders, 0))} delta={7.4} spark={daily.map((d) => d.orders)} tone="plum" />
        <Stat label="AOV" value={rupee(712)} delta={3.5} spark={daily.map((d) => d.aov)} tone="sky" />
        <Stat label="Covers" value="12,480" delta={6.1} tone="saffron" />
        <Stat label="Table turns" value="3.4×" delta={0.2} tone="chili" />
        <Stat label="RevPASH" value="₹312" hint="rev / seat-hour" />
      </div>
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 mb-5">
        <Card title="Sales vs online share" sub="Daily">
          <div className="h-[280px] -ml-2"><ResponsiveContainer><AreaChart data={daily}><defs><linearGradient id="an1" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor={C.green} stopOpacity={0.35} /><stop offset="100%" stopColor={C.green} stopOpacity={0} /></linearGradient></defs><CartesianGrid {...gridProps} /><XAxis dataKey="date" {...axisProps} interval={4} /><YAxis {...axisProps} tickFormatter={(v) => compact(v)} width={56} /><Tooltip content={<Tip />} /><Area dataKey="sales" name="Net sales" stroke={C.green} strokeWidth={2} fill="url(#an1)" /><Area dataKey="online" name="Online" stroke={C.red2} strokeWidth={2} fill="transparent" /></AreaChart></ResponsiveContainer></div>
        </Card>
        <Card title="Busy-ness heatmap" sub="Orders by day & hour — staff and prep to this">
          <div className="overflow-x-auto"><div className="min-w-[560px]">
            <div className="grid gap-1" style={{ gridTemplateColumns: '40px repeat(14, 1fr)' }}><div />{Array.from({ length: 14 }, (_, h) => <div key={h} className="text-[10px] text-faint text-center">{((h + 10) % 12) || 12}{h + 10 >= 12 ? 'p' : 'a'}</div>)}
              {heat.map((r) => <Fragment key={r.d}><div className="text-[11px] text-sub self-center">{r.d}</div>{r.v.map((v, h) => <div key={r.d + h} title={`${v} orders`} className="h-7 rounded" style={{ background: `rgba(229,70,42,${Math.min(1, v / 130)})` }} />)}</Fragment>)}
            </div>
          </div></div>
        </Card>
      </div>
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <Card title="Category performance" className="xl:col-span-2">
          <div className="h-[260px] -ml-2"><ResponsiveContainer><BarChart data={['Starters', 'Tandoor', 'Mains', 'Biryani & Rice', 'Breads', 'Oriental', 'Desserts', 'Beverages', 'Bar'].map((c) => ({ c, rev: menu.filter((m) => m.cat === c).reduce((a, m) => a + m.price * m.sold, 0), margin: menu.filter((m) => m.cat === c).reduce((a, m) => a + (m.price - m.cost) * m.sold, 0) }))}><CartesianGrid {...gridProps} /><XAxis dataKey="c" {...axisProps} /><YAxis {...axisProps} tickFormatter={(v) => compact(v)} width={56} /><Tooltip content={<Tip />} cursor={{ fill: 'rgb(var(--sunken))' }} /><Bar dataKey="rev" name="Revenue" fill={C.green} radius={[4, 4, 0, 0]} /><Bar dataKey="margin" name="Margin" fill={C.green3} radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div>
        </Card>
        <Card title="Guest mix">{[['New guests', 31, C.sky], ['Returning', 46, C.green], ['Members (loyalty)', 38, C.amber], ['Corporate', 7, C.plum]].map(([l, v, c]) => <div key={l as string} className="mb-3.5"><div className="flex justify-between text-[12.5px] mb-1"><span>{l}</span><b className="num">{v}%</b></div><div className="h-2 rounded-full bg-sunken overflow-hidden"><div className="h-full rounded-full" style={{ width: `${v}%`, background: c as string }} /></div></div>)}<div className="mt-4 text-[12.5px] text-sub">Avg visit gap for returning guests: <b className="text-ink">18 days</b></div></Card>
      </div>
    </div>
  )
}

/* ═════════════════════════ Reports center ═════════════════════════ */
const reportGroups: [string, string[]][] = [
  ['Sales', ['Day-end summary', 'Item-wise sales', 'Category-wise sales', 'Hourly / day-part sales', 'Channel-wise sales', 'Area / table-wise', 'Discount report', 'Complimentary report', 'Cancelled & void report', 'Modifier sales']],
  ['Payments & finance', ['Payment mode summary', 'Settlement report', 'Z-report history', 'Aggregator payout reconciliation', 'Tips report', 'Refunds', 'Expense report', 'P&L by outlet']],
  ['Tax', ['GSTR-1 summary', 'HSN/SAC-wise sales', 'B2B invoices', 'Tax by rate', 'Sec 9(5) aggregator report']],
  ['Inventory', ['Current stock', 'Consumption vs theoretical', 'Variance report', 'Wastage report', 'Purchase register', 'Vendor ledger', 'Stock transfer', 'Expiry report', 'Recipe costing sheet']],
  ['Kitchen & ops', ['KOT time by station', 'Late tickets', 'Table turn time', 'Reservation & no-shows', 'Online order SLA', 'Rider performance']],
  ['Guests & marketing', ['Customer list', 'RFM segments', 'Loyalty points ledger', 'Coupon redemption', 'Campaign ROI', 'Feedback & NPS', 'Abandoned carts']],
  ['Staff', ['Attendance', 'Captain sales', 'Void / discount by staff', 'Payroll register', 'Audit trail']],
]
export function Reports() {
  const [q, setQ] = useState('')
  return (
    <div>
      <PageHeader eyebrow="Insights" title="Reports Center" sub={`${reportGroups.reduce((a, g) => a + g[1].length, 0)} ready reports · export to Excel/PDF · schedule to email or WhatsApp every morning.`} actions={<><SearchBox value={q} onChange={setQ} placeholder="Find a report…" className="w-64" /><button className="btn btn-primary"><Mail size={15} />Scheduled reports</button></>} />
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {reportGroups.map(([g, rs]) => {
          const f = rs.filter((r) => r.toLowerCase().includes(q.toLowerCase()))
          if (!f.length) return null
          return <Card key={g} title={g} sub={`${rs.length} reports`} pad={false}><div className="px-2 pb-2">{f.map((r) => <button key={r} onClick={() => toast(`${r} — downloading .xlsx`)} className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-sunken text-left group"><FileBarChart size={15} className="text-faint group-hover:text-brand-600" /><span className="flex-1 text-[13px]">{r}</span><Download size={14} className="text-faint opacity-0 group-hover:opacity-100" /></button>)}</div></Card>
        })}
      </div>
    </div>
  )
}

/* ═════════════════════════ AI Forecast ═════════════════════════ */
const fc = Array.from({ length: 14 }, (_, i) => { const d = new Date(2026, 11, 10 + i); const wk = d.getDay(); const base = 520000 * (wk === 5 || wk === 6 ? 1.38 : wk === 0 ? 1.3 : 1) * (i === 14 ? 1.6 : 1) * (d.getDate() === 24 || d.getDate() === 25 ? 1.55 : 1); return { date: `${d.getDate()} Dec`, forecast: Math.round(base), lo: Math.round(base * 0.9), hi: Math.round(base * 1.1) } })
export function Forecast() {
  return (
    <div>
      <PageHeader eyebrow="Insights" title="AI Forecast" sub="Demand forecast from your history, weather, festivals and local events — turned into prep sheets, purchase suggestions and staffing." />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-5"><Stat label="Next 7 days (forecast)" value={compact(fc.slice(0, 7).reduce((a, d) => a + d.forecast, 0))} delta={9.8} /><Stat label="Forecast accuracy (30d)" value="93.6%" tone="plum" /><Stat label="Christmas Eve uplift" value="+55%" tone="chili" hint="vs normal Thu" /><Stat label="Suggested extra staff" value="+4" hint="Fri–Sun" tone="saffron" /></div>
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_380px] gap-5 mb-5">
        <Card title="Sales forecast · next 14 days" sub="Shaded band = 80% confidence">
          <div className="h-[300px] -ml-2"><ResponsiveContainer><ComposedChart data={fc}><CartesianGrid {...gridProps} /><XAxis dataKey="date" {...axisProps} /><YAxis {...axisProps} tickFormatter={(v) => compact(v)} width={56} /><Tooltip content={<Tip />} /><Area dataKey="hi" name="High" stroke="none" fill={C.green3} fillOpacity={0.4} /><Area dataKey="lo" name="Low" stroke="none" fill="rgb(var(--surface))" fillOpacity={1} /><Line dataKey="forecast" name="Forecast" stroke={C.green} strokeWidth={2.5} dot={{ r: 3 }} /></ComposedChart></ResponsiveContainer></div>
        </Card>
        <Card title="Signals the model is using">{[[CloudRain, 'Rain expected Sat evening', 'Delivery +18%, dine-in −9%'], [PartyPopper, 'Christmas Eve & Day', 'Park Street footfall peak'], [Calendar, 'Payday week', 'AOV +6% historically'], [TrendingUp, 'Winter menu launch', 'Nolen gur items trending +40%']].map(([I, t, d]) => { const Icon = I as typeof CloudRain; return <div key={t as string} className="flex gap-3 py-2.5 border-t border-line first:border-0"><span className="w-9 h-9 rounded-xl bg-sky2-50 dark:bg-sky2-600/20 text-sky2-600 grid place-items-center"><Icon size={16} /></span><div><div className="text-[13px] font-medium">{t as string}</div><div className="text-[12px] text-sub">{d as string}</div></div></div> })}</Card>
      </div>
      <Card pad={false} title="Tomorrow’s prep sheet" sub="Thu 10 Dec · forecast 412 orders · generated 23:00" action={<button className="btn btn-primary btn-sm" onClick={() => toast('Prep sheet sent to kitchen printer')}><ChefHat size={13} />Send to kitchen</button>}>
        <table className="tbl w-full"><thead><tr><th>Prep item</th><th>Station</th><th className="!text-right">Forecast use</th><th className="!text-right">On hand</th><th className="!text-right">Prep</th><th>By</th></tr></thead>
          <tbody>{[['Makhani gravy base', 'Curry', '17 L', '6 L', '11 L', '11:00'], ['Biryani rice (par-boiled)', 'Curry', '24 kg', '0', '24 kg', '11:30'], ['Marinated chicken tikka', 'Tandoor', '14 kg', '3 kg', '11 kg', '12:00'], ['Naan dough', 'Tandoor', '38 kg', '0', '38 kg', '11:00 & 17:00'], ['Kosha mangsho (base)', 'Curry', '9 kg', '2 kg', '7 kg', '12:30'], ['Mishti doi', 'Pastry', '90 cups', '30', '60 cups', 'Previous night']].map((r) => <tr key={r[0]}><td className="font-medium">{r[0]}</td><td><Badge>{r[1]}</Badge></td><td className="text-right num">{r[2]}</td><td className="text-right num text-sub">{r[3]}</td><td className="text-right num font-semibold text-brand-700 dark:text-brand-300">{r[4]}</td><td className="text-sub">{r[5]}</td></tr>)}</tbody></table>
      </Card>
    </div>
  )
}
