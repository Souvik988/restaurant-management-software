import { useMemo, useState } from 'react'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { AlertTriangle, BookOpen, Camera, Check, CheckCircle2, Copy, Download, FileText, Gift, HandCoins, KeyRound, Medal, Play, Plus, Search, Send, Siren, Sparkles, Trophy, Webhook, Wallet, Crown, Table2, MessageCircle } from 'lucide-react'
import { Advisor, Avatar, Badge, Bars, Card, CountUp, KV, Meter, PageHeader, Segmented, Stat, Status, Toggle, art, toast } from '@/components/ui'
import { C, Tip, axisProps, gridProps } from '@/components/charts'
import { daily, menu, outlets, staff, categories } from '@/data/mock'
import { alertRules, anomalies, apiKeys, attendance, budgets, cashflow, checklists, cohorts, franchisees, payables, receivables, webhooks } from '@/data/more'
import { cn, compact, rupee } from '@/lib/utils'

/* ══════════ FINANCE ══════════ */
export function UnitEconomics() {
  const [ch, setCh] = useState('Dine-in')
  const P: Record<string, [string, number][]> = {
    'Dine-in': [['Average bill', 1120], ['Discount', -48], ['Food cost', -336], ['Staff', -201], ['Rent & power', -134], ['Card/UPI fees', -11], ['Consumables', -22]],
    'Own App': [['Average bill', 642], ['Discount (coupon)', -58], ['Food cost', -193], ['Packaging', -38], ['Own delivery', -41], ['Gateway', -12], ['Staff share', -64]],
    Swiggy: [['Average bill', 594], ['Platform discount (your share)', -42], ['Food cost', -178], ['Packaging', -36], ['Commission 22% + GST', -154], ['Ads', -12], ['Staff share', -59]],
  }
  const rows = P[ch]; const left = rows.reduce((a, [, v]) => a + v, 0)
  return (
    <div>
      <PageHeader eyebrow="Finance" title="Unit Economics" sticker="u_tag.png" sub="What one order really earns on each channel, after every cost. The number that decides where to push growth." actions={<Segmented value={ch} onChange={setCh} options={Object.keys(P)} />} />
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 mb-5 stagger">
        <Stat fill="gold" label="Avg bill" value={rupee(rows[0][1])} /><Stat fill="red" label="Costs per order" value={rupee(-rows.slice(1).reduce((a, [, v]) => a + v, 0))} /><Stat fill="leaf" label="Contribution / order" value={rupee(left)} /><Stat fill="sky" label="Contribution margin" value={`${((left / rows[0][1]) * 100).toFixed(1)}%`} />
      </div>
      <div className="grid xl:grid-cols-[1.2fr_1fr] gap-5">
        <Card title={`One ${ch} order, ₹ by ₹`}>
          <div className="space-y-2">{rows.map(([k, v], i) => <div key={k} className="flex items-center gap-3"><span className="w-48 text-[13px]">{k}</span><div className="flex-1 h-7 rounded-lg bg-sunken border border-line overflow-hidden"><div className={cn('h-full border-r-[1.5px] border-edge origin-left animate-growx', i === 0 ? 'bg-haldi-400' : 'bg-plum-200')} style={{ width: `${(Math.abs(v) / rows[0][1]) * 100}%`, animationDelay: `${i * 60}ms` }} /></div><b className={cn('num w-20 text-right', v < 0 && 'text-brand-600')}>{v < 0 ? `−₹${-v}` : `₹${v}`}</b></div>)}
            <div className="flex items-center gap-3 pt-2 border-t-[1.5px] border-dashed border-line"><span className="w-48 font-bold">You keep</span><div className="flex-1 h-8 rounded-lg bg-sunken border border-line overflow-hidden"><div className="h-full bg-leaf-500 border-r-[1.5px] border-edge" style={{ width: `${(left / rows[0][1]) * 100}%` }} /></div><b className="font-display text-[22px] w-20 text-right text-leaf-600">₹{left}</b></div></div>
        </Card>
        <Advisor title="Levers on this number" items={[{ tone: 'idea', title: 'Packaging: switch to kraft boxes at ₹29', body: 'Saves ₹7/order on 2,780 own-app orders.', impact: '+₹19K/mo' }, { tone: 'warn', title: 'Coupon cost is 9% of own-app bill', body: 'Cap WINTER25 at ₹100 instead of ₹150.', impact: '+₹23K/mo' }, { tone: 'ok', title: 'Dine-in contribution is 2.4× Swiggy', body: 'Push booking + QR ordering on weekends.' }]} />
      </div>
    </div>
  )
}

export function CashFlow() {
  const bal = cashflow.reduce<number[]>((a, w) => [...a, (a.at(-1) ?? 1200000) + w.net], [])
  return (
    <div>
      <PageHeader eyebrow="Finance" title="Cash Flow & Bank" sticker="u_tag.png" sub="Money in and out every week, bank balance, runway, and what is due in the next 14 days." />
      <div className="grid grid-cols-2 xl:grid-cols-5 gap-3 mb-5 stagger">
        <Stat fill="gold" label="Bank balance" value={compact(1842600)} /><Stat fill="leaf" label="In (this week)" value={compact(cashflow.at(-1)!.inflow)} /><Stat fill="red" label="Out (this week)" value={compact(cashflow.at(-1)!.outflow)} /><Stat fill="sky" label="Due next 14 days" value={compact(payables.reduce((a, p) => a + p.amount, 0))} /><Stat fill="pink" label="Runway" value="4.6 months" hint="at current burn" />
      </div>
      <div className="grid xl:grid-cols-[1.5fr_1fr] gap-5">
        <Card title="Weekly cash in vs out" sub="Line = bank balance">
          <div className="h-[310px] -ml-2"><ResponsiveContainer><ComposedChart data={cashflow.map((w, i) => ({ ...w, out: -w.outflow, bal: bal[i] }))}><CartesianGrid {...gridProps} /><XAxis dataKey="week" {...axisProps} /><YAxis {...axisProps} tickFormatter={(v) => compact(v)} width={58} /><Tooltip content={<Tip />} /><Bar dataKey="inflow" name="In" fill="#9FD27F" stroke="#17110E" strokeWidth={1.2} radius={[5, 5, 0, 0]} /><Bar dataKey="out" name="Out" fill="#FF8A5B" stroke="#17110E" strokeWidth={1.2} radius={[0, 0, 5, 5]} /><Line dataKey="bal" name="Balance" stroke="#17110E" strokeWidth={2.5} dot={false} /></ComposedChart></ResponsiveContainer></div>
        </Card>
        <Card title="Coming up" pad={false}><table className="tbl w-full"><tbody>{payables.map((p) => <tr key={p.party}><td><b>{p.party}</b><div className="text-[11px] text-faint">{p.type}</div></td><td className="num font-bold">{rupee(p.amount)}</td><td><Badge tone={p.status === 'Overdue' ? 'red' : p.status === 'Due' ? 'amber' : 'gray'}>{p.due}</Badge></td></tr>)}</tbody></table></Card>
      </div>
    </div>
  )
}

export function BudgetActual() {
  return (
    <div>
      <PageHeader eyebrow="Finance" title="Budget vs Actual" sticker="u_tick_box.png" sub="Month-to-date against the plan, line by line, with a forecast of where you'll land." actions={<button className="btn btn-outline"><Download size={15} />Export</button>} />
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4 stagger">
        {budgets.map((b) => { const v = ((b.actual - b.budget) / b.budget) * 100; const good = b.good === 'up' ? v >= 0 : v <= 0; return (
          <div key={b.head} className={cn('card card-hover p-4', good ? '' : 'border-brand-500')}>
            <div className="flex justify-between items-start"><b className="text-[14px]">{b.head}</b><Badge tone={good ? 'green' : 'red'}>{v > 0 ? '+' : ''}{v.toFixed(1)}%</Badge></div>
            <div className="font-display font-bold text-[26px] mt-1">{compact(b.actual)}</div><div className="text-[12px] text-faint">budget {compact(b.budget)}</div>
            <div className="relative h-3 mt-3 rounded-full bg-sunken border border-line overflow-hidden"><div className={cn('h-full origin-left animate-growx', good ? 'bg-leaf-500' : 'bg-brand-500')} style={{ width: `${Math.min(100, (b.actual / b.budget) * 80)}%` }} /><div className="absolute top-0 bottom-0 w-[2px] bg-[#17110E]" style={{ left: '80%' }} /></div>
            <div className="text-[11.5px] text-sub mt-2">Forecast month-end: <b>{compact(b.actual * 1.04)}</b></div>
          </div>
        ) })}
      </div>
    </div>
  )
}

export function PayablesCredit() {
  return (
    <div>
      <PageHeader eyebrow="Finance" title="Payables & Credit" sticker="u_tag.png" sub="What you owe vendors and landlords, and what corporate and event customers owe you, with ageing and credit limits." />
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 mb-5 stagger">
        <Stat fill="red" label="You owe" value={compact(payables.reduce((a, p) => a + p.amount, 0))} /><Stat fill="leaf" label="Owed to you" value={compact(receivables.reduce((a, p) => a + p.amount, 0))} /><Stat fill="gold" label="Overdue to you" value={compact(receivables.filter((r) => r.status === 'Overdue').reduce((a, p) => a + p.amount, 0))} /><Stat fill="sky" label="Avg days to collect" value="27" />
      </div>
      <div className="grid xl:grid-cols-2 gap-5">
        <Card title="Payables" pad={false}><table className="tbl w-full"><thead><tr><th>Party</th><th>Amount</th><th>Due</th><th></th></tr></thead><tbody>{payables.map((p) => <tr key={p.party}><td><b>{p.party}</b><div className="text-[11px] text-faint">{p.type} · {p.age}d bill</div></td><td className="num font-bold">{rupee(p.amount)}</td><td><Badge tone={p.status === 'Overdue' ? 'red' : p.status === 'Due' ? 'amber' : 'gray'}>{p.due}</Badge></td><td><button className="btn btn-outline btn-sm h-7" onClick={() => toast(`Payment of ${rupee(p.amount)} scheduled`)}>Pay</button></td></tr>)}</tbody></table></Card>
        <Card title="Receivables" pad={false}><table className="tbl w-full"><thead><tr><th>Customer</th><th>Owed</th><th>Age</th><th>Limit used</th><th></th></tr></thead><tbody>{receivables.map((r) => <tr key={r.party}><td className="font-semibold">{r.party}</td><td className="num font-bold">{rupee(r.amount)}</td><td><Badge tone={r.age > 45 ? 'red' : r.age > 30 ? 'amber' : 'gray'}>{r.age}d</Badge></td><td>{r.limit ? <div className="w-24 h-2.5 rounded-full bg-sunken border border-line overflow-hidden"><div className={cn('h-full', r.amount / r.limit > 0.9 ? 'bg-brand-500' : 'bg-leaf-500')} style={{ width: `${Math.min(100, (r.amount / r.limit) * 100)}%` }} /></div> : '—'}</td><td><button className="btn btn-outline btn-sm h-7" onClick={() => toast(`Reminder with UPI link sent to ${r.party}`)}><Send size={12} />Remind</button></td></tr>)}</tbody></table></Card>
      </div>
    </div>
  )
}

/* ══════════ PEOPLE ══════════ */
const DC: Record<string, string> = { P: 'bg-leaf-300', L: 'bg-haldi-400', A: 'bg-brand-500 text-white', O: 'bg-sunken' }
export function Attendance() {
  return (
    <div>
      <PageHeader eyebrow="People" title="Attendance" sticker="u_tick_box.png" sub="Face or fingerprint clock-in on the POS tablet, late marks, overtime and leave, feeding straight into payroll." />
      <div className="grid grid-cols-2 xl:grid-cols-5 gap-3 mb-5 stagger"><Stat fill="leaf" label="Present today" value="38/42" /><Stat fill="gold" label="Late today" value="3" /><Stat fill="red" label="Absent" value="1" /><Stat fill="sky" label="Overtime (week)" value="62h" /><Stat fill="pink" label="On leave" value="2" /></div>
      <Card pad={false} title="Last 14 days" sub="P present · L late · A absent · O week off">
        <div className="overflow-x-auto"><table className="tbl w-full"><thead><tr><th>Staff</th><th>Clock-in</th>{Array.from({ length: 14 }, (_, i) => <th key={i} className="!px-1 text-center">{i + 26 > 30 ? i - 4 : i + 26}</th>)}<th>Late</th><th>OT</th></tr></thead>
          <tbody>{attendance.map((s) => <tr key={s.id}><td><div className="flex items-center gap-2"><Avatar name={s.name} size={26} /><div><b className="text-[13px]">{s.name}</b><div className="text-[11px] text-faint">{s.role}</div></div></div></td><td className="font-mono text-[12px]">{s.clockIn}</td>{s.days.map((d, i) => <td key={i} className="!px-0.5"><span className={cn('w-7 h-7 rounded-md grid place-items-center text-[11px] font-bold border border-edge/30', DC[d])}>{d}</span></td>)}<td className="num">{s.late}</td><td className="num">{s.ot}h</td></tr>)}</tbody></table></div>
      </Card>
    </div>
  )
}

export function Payroll() {
  const rows = staff.map((s, i) => { const sc = Math.round(s.pay * 0.06); const ot = (i % 4) * 950; const adv = i % 5 === 0 ? 3000 : 0; const pf = Math.round(s.pay * 0.12 * 0.5); const esi = s.pay < 21000 ? Math.round(s.pay * 0.0075) : 0; return { ...s, sc, ot, adv, pf, esi, net: s.pay + sc + ot - adv - pf - esi } })
  return (
    <div>
      <PageHeader eyebrow="People" title="Payroll" sticker="u_tag.png" sub="Salaries from attendance, service charge share, overtime, advances, PF and ESI. Approve once and pay everyone by bank or UPI." actions={<button className="btn btn-primary" onClick={() => toast('Payroll approved · 12 payouts queued · payslips on WhatsApp')}><Wallet size={15} />Approve & pay</button>} />
      <div className="grid grid-cols-2 xl:grid-cols-5 gap-3 mb-5 stagger"><Stat fill="gold" label="Gross payroll" value={compact(rows.reduce((a, r) => a + r.pay, 0))} /><Stat fill="leaf" label="Service charge pool" value={compact(rows.reduce((a, r) => a + r.sc, 0))} /><Stat fill="sky" label="Overtime" value={compact(rows.reduce((a, r) => a + r.ot, 0))} /><Stat fill="pink" label="Advances recovered" value={compact(rows.reduce((a, r) => a + r.adv, 0))} /><Stat fill="red" label="Net to pay" value={compact(rows.reduce((a, r) => a + r.net, 0))} /></div>
      <Card pad={false}><table className="tbl w-full"><thead><tr><th>Staff</th><th>Basic</th><th>Service charge</th><th>Overtime</th><th>Advance</th><th>PF</th><th>ESI</th><th>Net pay</th></tr></thead><tbody>{rows.map((r) => <tr key={r.id}><td><b>{r.name}</b><div className="text-[11px] text-faint">{r.role}</div></td><td className="num">{rupee(r.pay)}</td><td className="num text-leaf-600">+{rupee(r.sc)}</td><td className="num">{r.ot ? `+${rupee(r.ot)}` : '—'}</td><td className="num text-brand-600">{r.adv ? `−${rupee(r.adv)}` : '—'}</td><td className="num">−{rupee(r.pf)}</td><td className="num">{r.esi ? `−${rupee(r.esi)}` : '—'}</td><td className="font-display font-bold text-[17px]">{rupee(r.net)}</td></tr>)}</tbody></table></Card>
    </div>
  )
}

export function Performance() {
  const board = staff.filter((s) => s.sales).map((s, i) => ({ ...s, upsell: [18, 22, 11, 14, 26][i % 5], aov: [1240, 1180, 960, 1010, 1320][i % 5], tips: [3200, 2810, 1400, 1900, 2600][i % 5] })).sort((a, b) => b.sales - a.sales)
  return (
    <div>
      <PageHeader eyebrow="People" title="Performance" sticker="u_crown.png" sub="Who sells, who upsells, whose tables rate highest. Incentives calculate themselves." />
      <div className="grid md:grid-cols-3 gap-4 mb-5 items-end">
        {(board.length >= 3 ? [board[1], board[0], board[2]] : []).map((s, i) => { const place = [2, 1, 3][i]; return (
          <div key={s.id} className={cn('card text-center p-4 animate-rise', place === 1 ? 'block-gold pb-8' : place === 2 ? 'block-sky' : 'block-tang')} style={{ animationDelay: `${i * 100}ms` }}>
            {place === 1 && <Crown size={26} className="mx-auto animate-wiggle" />}<Avatar name={s.name} size={place === 1 ? 72 : 56} /><div className="font-display font-bold text-[22px] mt-1">{s.name}</div><div className="text-[12px] opacity-80">{s.role}</div><div className="font-display font-bold text-[30px]">{compact(s.sales)}</div><div className="text-[12px]">upsell {s.upsell}% · ★ {s.rating}</div>
          </div>
        ) })}
      </div>
      <Card pad={false}><table className="tbl w-full"><thead><tr><th>#</th><th>Staff</th><th>Sales</th><th>Avg bill</th><th>Upsell rate</th><th>Guest rating</th><th>Tips</th><th>Incentive</th></tr></thead><tbody>{board.map((s, i) => <tr key={s.id}><td className="font-display font-bold text-[18px]">{i + 1}</td><td className="font-semibold">{s.name}</td><td className="num font-bold">{compact(s.sales)}</td><td className="num">{rupee(s.aov)}</td><td><div className="flex items-center gap-2"><div className="w-20 h-2 rounded-full bg-sunken border border-line overflow-hidden"><div className="h-full bg-brand-500" style={{ width: `${s.upsell * 3}%` }} /></div>{s.upsell}%</div></td><td>★ {s.rating}</td><td className="num">{rupee(s.tips)}</td><td className="font-bold text-leaf-600">{rupee(Math.round(s.sales * 0.012))}</td></tr>)}</tbody></table></Card>
    </div>
  )
}

export function Checklists() {
  const [done, setDone] = useState<Record<string, number[]>>(Object.fromEntries(checklists.map((c) => [c.name, Array.from({ length: c.done }, (_, i) => i)])))
  return (
    <div>
      <PageHeader eyebrow="People" title="SOP Checklists" sticker="u_tick_box.png" sub="Opening, closing and hygiene routines with photo proof, time stamps and owner alerts when something is skipped." actions={<button className="btn btn-primary"><Plus size={15} />New checklist</button>} />
      <div className="grid md:grid-cols-2 gap-5 stagger">{checklists.map((c) => { const d = done[c.name] ?? []; const pct = (d.length / c.items.length) * 100; return (
        <Card key={c.name} title={c.name} sub={`${c.owner} · due ${c.due}`} action={<Meter value={pct} size={52} color={pct === 100 ? '#3E8B3A' : '#E8A33D'} />}>
          <div className="space-y-1">{c.items.map((it, i) => { const on = d.includes(i); return <button key={it} onClick={() => setDone((x) => ({ ...x, [c.name]: on ? d.filter((k) => k !== i) : [...d, i] }))} className={cn('w-full flex items-center gap-3 p-2 rounded-lg text-left transition hover:bg-sunken', on && 'opacity-70')}><span className={cn('w-6 h-6 rounded-md border-[1.5px] border-edge grid place-items-center transition', on ? 'bg-leaf-500 text-white animate-popin' : 'bg-surface')}>{on && <Check size={14} />}</span><span className={cn('flex-1 text-[13px]', on && 'line-through')}>{it}</span>{c.photo && i === 1 && <Camera size={14} className="text-faint" />}{on && <span className="text-[11px] text-faint">{10 + i}:{(i * 7) % 60 < 10 ? '0' : ''}{(i * 7) % 60}</span>}</button> })}</div>
        </Card>
      ) })}</div>
    </div>
  )
}

/* ══════════ INSIGHTS ══════════ */
export function BusinessAnalytics() {
  const [p, setP] = useState('30 days')
  const growth = menu.map((m, i) => ({ m, g: Math.round(Math.sin(i * 1.7) * 40) })).sort((a, b) => b.g - a.g)
  return (
    <div>
      <PageHeader eyebrow="Insights" title="Business Analytics" sticker="u_sparkle.png" sub="From gross sales to what is left and what leaked, who buys, what grows, and how each channel and weekday behaves." actions={<Segmented value={p} onChange={setP} options={['7 days', '30 days', 'Quarter']} />} />
      <div className="grid grid-cols-2 xl:grid-cols-6 gap-3 mb-5 stagger"><Stat fill="gold" label="Gross sales" value="₹48.1L" delta={8.6} /><Stat fill="leaf" label="Net revenue" value="₹45.3L" delta={8.3} /><Stat fill="sky" label="Buyers" value="9,412" delta={6.1} /><Stat fill="pink" label="Repeat buyers" value="38%" delta={2.2} /><Stat fill="tang" label="Best weekday" value="Saturday" /><Stat fill="red" label="Leakage" value="₹4.1L" hint="discounts, voids, waste" /></div>
      <div className="grid xl:grid-cols-[1.4fr_1fr] gap-5 mb-5">
        <Card title="Daily net revenue" sub="With 7-day average"><div className="h-[280px] -ml-2"><ResponsiveContainer><AreaChart data={daily.map((d, i, a) => ({ ...d, avg: Math.round(a.slice(Math.max(0, i - 6), i + 1).reduce((x, y) => x + y.sales, 0) / Math.min(7, i + 1)) }))}><defs><linearGradient id="ba" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="rgb(var(--b500))" stopOpacity={0.4} /><stop offset="100%" stopColor="rgb(var(--b500))" stopOpacity={0} /></linearGradient></defs><CartesianGrid {...gridProps} /><XAxis dataKey="date" {...axisProps} interval={4} /><YAxis {...axisProps} tickFormatter={(v) => compact(v)} width={56} /><Tooltip content={<Tip />} /><Area dataKey="sales" name="Net" stroke="rgb(var(--b500))" strokeWidth={2} fill="url(#ba)" /><Area dataKey="avg" name="7-day avg" stroke="#17110E" strokeDasharray="5 4" fill="transparent" strokeWidth={2} /></AreaChart></ResponsiveContainer></div></Card>
        <Card title="Where money leaked" sub="This period">{[['Discounts & coupons', 286100, 'bg-plum-200'], ['Wastage', 61400, 'bg-tang-300'], ['Voids & comps', 38200, 'bg-haldi-400'], ['Refunds', 21900, 'bg-sky2-300'], ['Cash short', 2400, 'bg-brand-500']].map(([k, v, c]) => <div key={k as string} className="flex items-center gap-3 py-2 border-b border-dashed border-line last:border-0"><span className={cn('w-3.5 h-3.5 rounded border border-edge', c as string)} /><span className="flex-1 text-[13px]">{k as string}</span><b className="num">{compact(v as number)}</b></div>)}</Card>
      </div>
      <div className="grid lg:grid-cols-3 gap-5">
        <Card title="Fastest growing dishes">{growth.slice(0, 6).map(({ m, g }) => <div key={m.id} className="flex items-center justify-between py-1.5 text-[13px]"><span>{m.name}</span><b className="text-leaf-600">+{g}%</b></div>)}</Card>
        <Card title="Falling dishes">{growth.slice(-6).reverse().map(({ m, g }) => <div key={m.id} className="flex items-center justify-between py-1.5 text-[13px]"><span>{m.name}</span><b className="text-brand-600">{g}%</b></div>)}</Card>
        <Card title="Customer type"><Bars rows={[{ label: 'One-time', value: 5836, color: 'bg-sky2-300' }, { label: 'Repeat (2–4)', value: 2448, color: 'bg-haldi-400' }, { label: 'Regular (5+)', value: 1128, color: 'bg-brand-500' }, { label: 'Corporate / B2B', value: 64, color: 'bg-leaf-400' }]} /></Card>
      </div>
    </div>
  )
}

export function Cohorts() {
  return (
    <div>
      <PageHeader eyebrow="Insights" title="Retention Cohorts" sticker="u_heart.png" sub="Of the guests who first ordered in a month, how many came back in each month after. The truest test of food and service." />
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 mb-5 stagger"><Stat fill="gold" label="Month-1 return" value="51%" delta={4.1} /><Stat fill="leaf" label="Month-3 return" value="33%" /><Stat fill="sky" label="Guest lifetime value" value="₹6,840" /><Stat fill="pink" label="Payback on acquisition" value="1.6 orders" /></div>
      <Card pad={false} title="Monthly cohorts" sub="% of the cohort ordering again"><div className="overflow-x-auto p-5"><table className="w-full text-[12.5px]"><thead><tr><th className="text-left">Cohort</th><th className="text-left">Guests</th>{Array.from({ length: 7 }, (_, i) => <th key={i} className="px-1">M{i}</th>)}</tr></thead><tbody>{cohorts.map((c) => <tr key={c.m}><td className="font-bold py-1 pr-3">{c.m}</td><td className="num pr-3">{c.size}</td>{Array.from({ length: 7 }, (_, i) => <td key={i} className="p-0.5">{c.ret[i] !== undefined ? <div className="h-9 rounded-md grid place-items-center font-bold border border-edge/20" style={{ background: `rgba(215,56,26,${c.ret[i] / 110})`, color: c.ret[i] > 50 ? 'white' : 'inherit' }}>{c.ret[i]}%</div> : null}</td>)}</tr>)}</tbody></table></div></Card>
    </div>
  )
}

export function Anomalies() {
  const SV: Record<string, string> = { high: 'bg-brand-500 text-white', med: 'bg-haldi-400', low: 'bg-sky2-300' }
  return (
    <div>
      <PageHeader eyebrow="Insights · always watching" title="Anomaly Radar" sticker="u_bell.png" sub="Brain compares every outlet, cashier, station and channel against its own normal and shouts when something is off: fraud, over-portioning, slow kitchens, payout gaps." />
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 mb-5 stagger"><Stat fill="red" label="High severity" value={anomalies.filter((a) => a.sev === 'high').length} /><Stat fill="gold" label="Medium" value={anomalies.filter((a) => a.sev === 'med').length} /><Stat fill="sky" label="Signals checked today" value="14,280" /><Stat fill="leaf" label="Money saved (month)" value="₹38K" /></div>
      <div className="space-y-3 stagger">{anomalies.map((a) => <div key={a.title} className="card card-hover p-4 flex items-center gap-4"><span className={cn('w-12 h-12 rounded-xl border-[1.5px] border-edge grid place-items-center shrink-0', SV[a.sev])}><Siren size={20} className={a.sev === 'high' ? 'animate-wiggle' : ''} /></span><div className="flex-1 min-w-0"><div className="flex items-center gap-2"><b className="text-[15px]">{a.title}</b><span className={cn('chip border border-edge uppercase text-[10px]', SV[a.sev])}>{a.sev}</span></div><div className="text-[13px] text-sub mt-0.5">{a.body}</div><div className="text-[11.5px] text-faint mt-1">{a.when} · {a.who}</div></div><div className="font-display font-bold text-[26px] text-brand-600 w-24 text-right">{a.metric}</div><div className="flex flex-col gap-1.5"><button className="btn btn-primary btn-sm" onClick={() => toast('Investigation opened · CCTV clips attached')}>Investigate</button><button className="btn btn-ghost btn-sm" onClick={() => toast('Marked as expected')}>It's fine</button></div></div>)}</div>
    </div>
  )
}

export function Explorer() {
  const [dim, setDim] = useState('Category')
  const [met, setMet] = useState('Revenue')
  const data = useMemo(() => {
    const key = (m: typeof menu[0]) => (dim === 'Category' ? m.cat : dim === 'Station' ? m.station : m.veg ? 'Veg' : 'Non-veg')
    const g: Record<string, { rev: number; plates: number; margin: number }> = {}
    menu.forEach((m) => { const k = key(m); g[k] ??= { rev: 0, plates: 0, margin: 0 }; g[k].rev += m.price * m.sold; g[k].plates += m.sold; g[k].margin += (m.price - m.cost) * m.sold })
    return Object.entries(g).map(([k, v]) => ({ k, v: met === 'Revenue' ? v.rev : met === 'Plates' ? v.plates : v.margin })).sort((a, b) => b.v - a.v)
  }, [dim, met])
  return (
    <div>
      <PageHeader eyebrow="Insights" title="Data Explorer" sticker="u_sparkle.png" sub="Slice any number by any dimension. Save a view as a report, schedule it to WhatsApp or email." actions={<><button className="btn btn-outline"><Download size={15} />CSV</button><button className="btn btn-primary" onClick={() => toast('View saved to Reports Center')}>Save view</button></>} />
      <Card className="mb-5"><div className="flex flex-wrap items-end gap-3"><label className="block"><span className="text-[12px] font-bold">Group by</span><Segmented value={dim} onChange={setDim} options={['Category', 'Station', 'Veg / Non-veg']} /></label><label className="block"><span className="text-[12px] font-bold">Measure</span><Segmented value={met} onChange={setMet} options={['Revenue', 'Plates', 'Margin']} /></label><label className="block"><span className="text-[12px] font-bold">Outlet</span><select className="input w-44">{['All outlets', ...outlets.map((o) => o.name)].map((o) => <option key={o}>{o}</option>)}</select></label></div></Card>
      <div className="grid xl:grid-cols-[1.3fr_1fr] gap-5">
        <Card title={`${met} by ${dim}`}><div className="h-[340px] -ml-2"><ResponsiveContainer><BarChart data={data}><CartesianGrid {...gridProps} /><XAxis dataKey="k" {...axisProps} interval={0} tick={{ ...axisProps.tick, fontSize: 10.5 }} /><YAxis {...axisProps} tickFormatter={(v) => (met === 'Plates' ? v : compact(v))} width={56} /><Tooltip content={<Tip fmt={(v) => (met === 'Plates' ? v.toLocaleString('en-IN') : compact(v))} />} cursor={{ fill: 'rgb(var(--sunken))' }} /><Bar dataKey="v" name={met} radius={[6, 6, 0, 0]} stroke="#17110E" strokeWidth={1.5}>{data.map((_, i) => <Cell key={i} fill={['rgb(var(--b500))', '#FFC93C', '#8FD0DA', '#F7B2C4', '#9FD27F', '#FF8A5B'][i % 6]} />)}</Bar></BarChart></ResponsiveContainer></div></Card>
        <Card pad={false} title="Table"><table className="tbl w-full"><thead><tr><th>{dim}</th><th>{met}</th><th>Share</th></tr></thead><tbody>{data.map((d) => <tr key={d.k}><td className="font-semibold">{d.k}</td><td className="num">{met === 'Plates' ? d.v.toLocaleString('en-IN') : compact(d.v)}</td><td className="num">{((d.v / data.reduce((a, x) => a + x.v, 0)) * 100).toFixed(1)}%</td></tr>)}</tbody></table></Card>
      </div>
    </div>
  )
}

/* ══════════ ORGANISATION ══════════ */
export function Franchise() {
  return (
    <div>
      <PageHeader eyebrow="Organisation" title="Franchise & Royalty" sticker="logo_stamp.png" sub="Franchise outlets on the same menu and recipes. Royalty calculated from their live sales, audits scored, and brand standards enforced." actions={<button className="btn btn-primary"><Plus size={15} />Add franchisee</button>} />
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 mb-5 stagger"><Stat fill="gold" label="Franchise sales (month)" value={compact(franchisees.reduce((a, f) => a + f.sales, 0))} /><Stat fill="leaf" label="Royalty due" value={compact(franchisees.reduce((a, f) => a + f.sales * f.royalty / 100, 0))} /><Stat fill="sky" label="Avg audit score" value="84" /><Stat fill="red" label="Unpaid royalty" value="1" /></div>
      <div className="grid sm:grid-cols-2 gap-4 stagger">{franchisees.map((f) => <div key={f.name} className="card card-hover p-4"><div className="flex items-center gap-3"><img src={art('logo_stamp.png')} alt="" className="w-12 h-12" /><div className="flex-1"><b className="block text-[15px]">{f.name}</b><span className="text-[12px] text-faint">{f.owner} · since {f.since}</span></div><span className={cn('w-11 h-11 rounded-xl grid place-items-center font-display font-bold text-[22px] border-[1.5px] border-edge', f.grade === 'A' ? 'bg-leaf-300' : f.grade === 'B' ? 'bg-haldi-400' : 'bg-brand-500 text-white')}>{f.grade}</span></div><div className="grid grid-cols-3 gap-2 mt-3 text-center">{[['Sales', compact(f.sales)], ['Royalty', `${f.royalty}% · ${compact(f.sales * f.royalty / 100)}`], ['Audit', `${f.audit}/100`]].map(([k, v]) => <div key={k} className="soft p-2"><div className="text-[10.5px] text-faint">{k}</div><b className="text-[13px]">{v}</b></div>)}</div><div className="flex items-center justify-between mt-3">{f.paid ? <Badge tone="green">Royalty paid</Badge> : <Badge tone="red">Royalty overdue</Badge>}<button className="btn btn-outline btn-sm">Audit report</button></div></div>)}</div>
    </div>
  )
}

export function AlertRules() {
  const [rules, setRules] = useState(alertRules)
  return (
    <div>
      <PageHeader eyebrow="Organisation" title="Alert Rules" sticker="u_bell.png" sub="Decide what wakes you up. Thresholds, who gets told, and on which channel." actions={<button className="btn btn-primary"><Plus size={15} />New rule</button>} />
      <Card pad={false}><table className="tbl w-full"><thead><tr><th>When</th><th>Send via</th><th>To</th><th>Fired (30d)</th><th>On</th></tr></thead><tbody>{rules.map((r, i) => <tr key={r.name}><td className="font-semibold flex items-center gap-2"><Siren size={15} className="text-brand-500" />{r.name}</td><td><Badge tone={r.channel.includes('WhatsApp') ? 'green' : 'blue'}>{r.channel}</Badge></td><td>{r.to}</td><td className="num">{r.fired}</td><td><Toggle size="sm" on={r.on} onChange={(v) => setRules((l) => l.map((x, k) => (k === i ? { ...x, on: v } : x)))} /></td></tr>)}</tbody></table></Card>
      <div className="mt-5 card p-4 kraft flex items-center gap-4"><MessageCircle size={28} className="text-leaf-600" /><div className="flex-1"><b className="font-display text-[20px]">Daily owner digest on WhatsApp</b><div className="text-[12.5px] text-sub">Sales, food cost, top dish, 3 decisions — every night at 11:30 PM.</div></div><Toggle on /></div>
    </div>
  )
}

export function Developer() {
  return (
    <div>
      <PageHeader eyebrow="Organisation" title="Developer & API" sticker="u_sparkle.png" sub="Keys for your Apna Dhaba app, rider app and partners. Webhooks for real-time events. Every call logged." actions={<button className="btn btn-primary"><KeyRound size={15} />New key</button>} />
      <div className="grid xl:grid-cols-2 gap-5">
        <Card title="API keys" pad={false}><table className="tbl w-full"><thead><tr><th>Name</th><th>Key</th><th>Scope</th><th>Last used</th><th></th></tr></thead><tbody>{apiKeys.map((k) => <tr key={k.name}><td className="font-semibold">{k.name}</td><td className="font-mono text-[12px]">{k.key}</td><td className="text-[12px]">{k.scope}</td><td className="text-[12px] text-faint">{k.last}</td><td><button className="btn btn-ghost btn-icon h-7 w-7" onClick={() => toast('Key copied')}><Copy size={13} /></button></td></tr>)}</tbody></table></Card>
        <Card title="Webhooks" pad={false}><table className="tbl w-full"><thead><tr><th>Endpoint</th><th>Events</th><th>Success</th></tr></thead><tbody>{webhooks.map((w) => <tr key={w.url}><td className="font-mono text-[11.5px] break-all">{w.url}</td><td className="text-[12px]">{w.events}</td><td><Badge tone="green">{w.ok}%</Badge></td></tr>)}</tbody></table></Card>
      </div>
      <Card title="Request log" sub="Last 8 calls" className="mt-5" pad={false}><table className="tbl w-full font-mono text-[12px]"><tbody>{[['POST', '/v1/orders', 201, '84ms', 'Apna Dhaba app'], ['GET', '/v1/menu?outlet=o1', 200, '22ms', 'Apna Dhaba app'], ['PATCH', '/v1/deliveries/D-881', 200, '41ms', 'Rider app'], ['GET', '/v1/customers/c12/wallet', 200, '18ms', 'Apna Dhaba app'], ['POST', '/v1/refunds', 202, '96ms', 'Apna Dhaba app'], ['GET', '/v1/finance/daybook', 200, '310ms', 'Tally connector'], ['POST', '/v1/tables/T6/calls', 201, '31ms', 'Table QR'], ['GET', '/v1/menu?outlet=o9', 404, '9ms', 'Apna Dhaba app']].map(([m, p, s, t, c], i) => <tr key={i}><td><Badge tone={m === 'GET' ? 'blue' : m === 'POST' ? 'green' : 'amber'}>{m}</Badge></td><td>{p}</td><td><Badge tone={(s as number) < 300 ? 'green' : 'red'}>{s}</Badge></td><td>{t}</td><td className="font-sans text-faint">{c}</td></tr>)}</tbody></table></Card>
    </div>
  )
}

export function Help() {
  const [q, setQ] = useState('')
  const arts = [['Set up your first outlet', 'Getting started', '4 min'], ['Menu Intelligence: read the matrix', 'Menu', '6 min'], ['Connect Swiggy & Zomato', 'Online', '3 min'], ['Run day close & Z-report', 'Finance', '5 min'], ['Spin & Win: set odds safely', 'Growth', '4 min'], ['Theme Studio: festival themes', 'Online', '5 min'], ['Stock count on a tablet', 'Supply', '7 min'], ['Payroll with service charge', 'People', '6 min'], ['Table QR ordering', 'Service', '4 min']]
  return (
    <div>
      <PageHeader eyebrow="Organisation" title="Help & Tutorials" sticker="chotu_wave.webp" sub="Short videos and guides for every screen, in English, हिंदी and Bangla. Real people on chat 9 AM – 1 AM." />
      <div className="card p-5 mb-5 block-red relative overflow-hidden"><div className="absolute -right-16 -top-16 w-60 h-60 rounded-full burst-bg animate-spin-slow" /><div className="relative font-display font-bold text-[28px]">Kya madad chahiye?</div><div className="relative flex gap-2 mt-3 max-w-xl"><input value={q} onChange={(e) => setQ(e.target.value)} className="input h-11 text-[14px] text-ink" placeholder="Search guides…" /><button className="btn btn-hot btn-lg"><Search size={16} /></button></div></div>
      <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4 stagger">{arts.filter((a) => a[0].toLowerCase().includes(q.toLowerCase())).map(([t, c, d], i) => <button key={t} className="card card-hover p-4 text-left flex gap-3" onClick={() => toast(`Playing: ${t}`)}><span className={cn('w-14 h-14 rounded-xl border-[1.5px] border-edge grid place-items-center shrink-0', ['bg-haldi-400', 'bg-sky2-300', 'bg-plum-200', 'bg-leaf-300', 'bg-tang-300'][i % 5])}><Play size={20} /></span><span><b className="block text-[14px]">{t}</b><span className="text-[12px] text-faint">{c} · {d} video</span></span></button>)}</div>
    </div>
  )
}

