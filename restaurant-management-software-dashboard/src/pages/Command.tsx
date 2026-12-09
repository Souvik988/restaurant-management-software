import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, Cell, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { AlertTriangle, ArrowRight, Banknote, Brain, CheckCircle2, Landmark, Send, Smartphone, Sparkles, TrendingUp, Wallet } from 'lucide-react'
import { Advisor, Badge, Card, CountUp, KV, Meter, PageHeader, Segmented, Stat, art, toast } from '@/components/ui'
import { C, Tip, axisProps, gridProps } from '@/components/charts'
import { daily, outlets, pnl, reconciliation } from '@/data/mock'
import { receivables } from '@/data/more'
import { answer, todayAdvice, type Answer } from '@/lib/brain'
import { cn, compact, rupee } from '@/lib/utils'

/* ── Founder View ─────────────────────────────────────────────── */
export function Founder() {
  const [m, setM] = useState('December')
  const nav = useNavigate()
  const net = pnl.find((p) => p.line === 'Net sales')!.mtd
  const ebitda = pnl.find((p) => p.line === 'EBITDA')!.mtd
  const orders = daily.reduce((a, d) => a + d.orders, 0)
  const water = [
    { k: 'Gross sales', v: 4812400, c: C.ink }, { k: 'Discounts', v: -286100, c: '#E5487F' }, { k: 'Food cost', v: -1371400, c: '#FF8A5B' },
    { k: 'Staff', v: -812000, c: '#FFC93C' }, { k: 'Rent & power', v: -486000, c: '#8FD0DA' }, { k: 'Aggregators', v: -402600, c: '#F7B2C4' },
    { k: 'Marketing + other', v: -222200, c: '#9FD27F' }, { k: 'Profit', v: ebitda, c: 'rgb(var(--b500))' },
  ]
  let run = 0
  const wf = water.map((w, i) => {
    if (i === 0) { run = w.v; return { k: w.k, base: 0, val: w.v, c: w.c } }
    if (i === water.length - 1) return { k: w.k, base: 0, val: w.v, c: w.c }
    run += w.v
    return { k: w.k, base: run, val: -w.v, c: w.c }
  })
  const perOrder = [
    ['Average bill', 748], ['Discount', -44], ['Food & packaging', -232], ['Staff share', -122], ['Rent & power share', -73], ['Aggregator fee share', -61], ['Other', -34],
  ] as const
  const left = perOrder.reduce((a, [, v]) => a + v, 0)
  return (
    <div>
      <PageHeader eyebrow="For the owner" title="Founder View" sticker="chotu_map.webp" sub="The whole business on one page: what you sold, what it cost, what's left in the bank, and what to decide this month."
        actions={<><Segmented value={m} onChange={setM} options={['October', 'November', 'December']} /><button className="btn btn-primary" onClick={() => toast('Monthly pack sent to WhatsApp')}><Send size={15} />Send to my WhatsApp</button></>} />
      <div className="grid grid-cols-2 xl:grid-cols-5 gap-3 stagger mb-5">
        <Stat fill="gold" label="Sales (net)" value={<CountUp value={net} fmt={compact} />} delta={8.3} hint="vs Nov" />
        <Stat fill="sky" label="Orders" value={<CountUp value={orders} />} delta={6.1} />
        <Stat fill="red" label="Profit (EBITDA)" value={<CountUp value={ebitda} fmt={compact} />} delta={20.9} hint="27.2% margin" />
        <Stat fill="leaf" label="Per order profit" value={rupee(left)} delta={4.2} />
        <Stat fill="pink" label="Next month (forecast)" value="₹49.2L" delta={8.7} hint="Christmas + NYE" />
      </div>
      <div className="grid xl:grid-cols-[1.5fr_1fr] gap-5 mb-5">
        <Card title="The rupees left after each layer of cost" sub="December so far · all outlets">
          <div className="h-[310px] -ml-2"><ResponsiveContainer><BarChart data={wf}><CartesianGrid {...gridProps} /><XAxis dataKey="k" {...axisProps} interval={0} tick={{ ...axisProps.tick, fontSize: 10.5 }} /><YAxis {...axisProps} tickFormatter={(v) => compact(v)} width={56} /><Tooltip content={<Tip />} cursor={{ fill: 'rgb(var(--sunken))' }} /><Bar dataKey="base" stackId="a" fill="transparent" /><Bar dataKey="val" name="Amount" stackId="a" radius={[6, 6, 0, 0]} stroke="#17110E" strokeWidth={1.5}>{wf.map((w) => <Cell key={w.k} fill={w.c} />)}</Bar></BarChart></ResponsiveContainer></div>
        </Card>
        <Card title="What one order earns" sub="Average dine-in + online order">
          {perOrder.map(([k, v]) => <KV key={k} k={k} v={<span className={v < 0 ? 'text-brand-600' : ''}>{v < 0 ? `−₹${-v}` : `₹${v}`}</span>} />)}
          <KV strong k="Left with you" v={<span className="text-leaf-600 font-display text-[22px]">₹{left}</span>} />
          <div className="mt-3 h-4 rounded-full overflow-hidden flex border-[1.5px] border-edge">{perOrder.slice(1).map(([k, v], i) => <div key={k} title={k} style={{ width: `${(-v / 748) * 100}%`, background: ['#E5487F', '#FF8A5B', '#FFC93C', '#8FD0DA', '#F7B2C4', '#9FD27F'][i] }} />)}<div className="bg-brand-500 flex-1" title="Profit" /></div>
        </Card>
      </div>
      <div className="grid lg:grid-cols-3 gap-5 mb-5">
        <Card title="Decision alerts" sub="Things to look at this month" tone="ink">
          <div className="space-y-3">
            {[
              ['Zomato short-paid ₹3,412', 'Dispute before 15 Dec or it is lost', '/finance/reconciliation'],
              ['New Town food cost 33.1%', '3 pts above chain. Paneer over-portioning flagged', '/anomalies'],
              ['Apollo canteen owes ₹54.8K for 63 days', 'Over credit terms — pause supplies?', '/finance/receivables'],
              ['Gariahat closing early 4 days', 'Lost ~₹62K of late-night delivery', '/outlets'],
            ].map(([t, b, to]) => (
              <button key={t} onClick={() => nav(to)} className="w-full text-left flex gap-2.5 group"><AlertTriangle size={16} className="text-brand-500 mt-0.5 shrink-0" /><span className="flex-1"><b className="text-[13px] group-hover:underline">{t}</b><span className="block text-[12px] text-sub">{b}</span></span><ArrowRight size={14} className="text-faint mt-1" /></button>
            ))}
          </div>
        </Card>
        <Card title="Cash box" sub="Where your money is today">
          <div className="space-y-2.5">
            {[[Landmark, 'Bank (HDFC current)', 1842600, 'bg-sky2-300'], [Smartphone, 'UPI / gateway to settle', 214800, 'bg-leaf-300'], [Banknote, 'Cash in drawers', 46200, 'bg-haldi-400'], [Wallet, 'Owed by aggregators', 324700, 'bg-plum-200']].map(([I, l, v, c]) => {
              const Icon = I as typeof Landmark
              return <div key={l as string} className="flex items-center gap-3"><span className={cn('w-9 h-9 rounded-lg grid place-items-center border-[1.5px] border-edge text-[#17110E]', c as string)}><Icon size={16} /></span><span className="flex-1 text-[13px]">{l as string}</span><b className="num font-display text-[17px]">{compact(v as number)}</b></div>
            })}
            <KV strong k="Business customers owe" v={compact(receivables.reduce((a, r) => a + r.amount, 0))} />
          </div>
        </Card>
        <Card title="Stores side by side" sub="This month">
          <div className="space-y-3">{outlets.filter((o) => o.sales).map((o) => (
            <div key={o.id}>
              <div className="flex justify-between text-[12.5px] mb-1"><b>{o.name}</b><span className="num">{compact(o.sales * 26)} · <span className={o.foodCost > 32 ? 'text-brand-600 font-bold' : 'text-leaf-600 font-bold'}>{o.foodCost}% FC</span></span></div>
              <div className="h-3 rounded-full bg-sunken border border-line overflow-hidden"><div className="h-full bg-brand-500 origin-left animate-growx" style={{ width: `${(o.sales / 248600) * 100}%` }} /></div>
            </div>
          ))}</div>
        </Card>
      </div>
      <Card title="Where orders come from and where they go wrong" sub="Last 30 days · cancellations and refunds by channel" pad={false}>
        <table className="tbl w-full"><thead><tr><th>Channel</th><th>Orders</th><th>Sales</th><th>Avg bill</th><th>Cancelled</th><th>Refunds</th><th>You keep per ₹100</th></tr></thead>
          <tbody>{[['Dine-in', 5410, 2140000, 0.4, 0.1, 96], ['Own App + Web', 2780, 612000, 1.8, 0.9, 91], ['Swiggy', 2460, 808000, 2.9, 1.6, 71], ['Zomato', 2290, 742000, 6.1, 2.2, 70], ['Takeaway', 990, 214000, 0.6, 0.2, 95], ['ONDC', 380, 98000, 3.4, 1.1, 88]].map(([c, o, s, cx, rf, keep]) => (
            <tr key={c as string}><td className="font-semibold">{c}</td><td className="num">{(o as number).toLocaleString('en-IN')}</td><td className="num">{compact(s as number)}</td><td className="num">{rupee((s as number) / (o as number))}</td><td><Badge tone={(cx as number) > 4 ? 'red' : (cx as number) > 2 ? 'amber' : 'green'}>{cx}%</Badge></td><td className="num">{rf}%</td>
              <td><div className="flex items-center gap-2"><div className="w-28 h-2.5 rounded-full bg-sunken border border-line overflow-hidden"><div className="h-full bg-leaf-500" style={{ width: `${keep}%` }} /></div><b className="num">₹{keep}</b></div></td></tr>
          ))}</tbody></table>
      </Card>
    </div>
  )
}

/* ── ServeOS Brain ────────────────────────────────────────────── */
export function BrainPage() {
  const [q, setQ] = useState('')
  const [a, setA] = useState<Answer | null>(null)
  const nav = useNavigate()
  const health = [['Menu', 72, '#FFC93C', '3 dogs, 2 underpriced stars'], ['Kitchen', 81, '#8FD0DA', 'ticket time 11m 40s'], ['Guests', 88, '#9FD27F', '4.5★ avg, 38% repeat'], ['Money', 76, 'rgb(var(--b500))', 'food cost 0.8 pt high'], ['Team', 69, '#F7B2C4', 'weekend understaffed']] as const
  const ask = (t: string) => { setQ(t); setA(answer(t)) }
  return (
    <div>
      <PageHeader eyebrow="Your business coach" title="ServeOS Brain" sticker="chotu_cook.webp" sub="Reads every bill, KOT, stock movement and review, then tells you in plain words how to run the dhaba better. Updated every 15 minutes." />
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-5 stagger">
        {health.map(([k, v, c, s]) => <div key={k} className="card card-hover p-4 flex flex-col items-center text-center"><Meter value={v} color={c} size={78} /><b className="mt-2 font-display text-[18px]">{k}</b><span className="text-[11.5px] text-faint">{s}</span></div>)}
      </div>
      <div className="card p-5 mb-5 kraft relative overflow-hidden">
        <img src={art('chotu_wave.webp')} alt="" className="absolute right-4 -bottom-3 w-28 opacity-90 animate-floaty hidden md:block" />
        <div className="font-display font-bold text-[24px]">Ask anything</div>
        <form onSubmit={(e) => { e.preventDefault(); ask(q) }} className="flex gap-2 mt-3 max-w-2xl"><input value={q} onChange={(e) => setQ(e.target.value)} className="input h-11 text-[14px]" placeholder="Which dishes should I remove? · What will run out tonight?" /><button className="btn btn-primary btn-lg"><Sparkles size={16} />Ask</button></form>
        <div className="flex flex-wrap gap-2 mt-3 max-w-3xl">{['How is business this week?', 'What prices can I raise?', 'Which dishes should I remove?', 'Are my regulars coming back?', 'How much are aggregators costing me?'].map((s) => <button key={s} onClick={() => ask(s)} className="chip bg-surface border-[1.5px] border-edge h-7 hover:bg-haldi-300">{s}</button>)}</div>
        {a && <div className="mt-4 max-w-2xl soft p-4 animate-popin"><p className="text-[14px] font-medium">{a.text}</p>{a.bullets && <ul className="mt-2 space-y-1 text-[13px]">{a.bullets.map((b) => <li key={b}>→ {b}</li>)}</ul>}{a.to && <button onClick={() => nav(a.to!.path)} className="btn btn-hot btn-sm mt-3">{a.to.label}<ArrowRight size={13} /></button>}</div>}
      </div>
      <div className="grid xl:grid-cols-[1.3fr_1fr] gap-5">
        <Advisor items={todayAdvice()} title="Today's playbook" />
        <div className="space-y-5">
          <Card title="This week's plan" sub="If I ran your dhaba, I'd do this" tone="gold">
            {[['Mon', 'Re-price 4 plowhorses (+₹1.2L/mo)'], ['Tue', 'Biryani BOGO for lapsed regulars on WhatsApp'], ['Wed', 'Count paneer + butter at close; check variance'], ['Thu', 'Launch weekday lunch thali on own app'], ['Fri', 'Extra steward + tandoor helper 19:30–22:30'], ['Sat', 'Push Puzzle dishes on the specials board'], ['Sun', 'Review week in Founder View, send to partners']].map(([d, t], i) => (
              <label key={d} className="flex items-center gap-3 py-1.5 border-b border-dashed border-line last:border-0 cursor-pointer"><input type="checkbox" defaultChecked={i < 2} className="w-4 h-4 accent-brand-500" /><b className="w-9 font-display">{d}</b><span className="text-[13px]">{t}</span></label>
            ))}
          </Card>
          <Card title="What Brain learnt this month">
            {['Rainy evenings lift delivery 22% — pre-stage riders when the forecast says rain.', 'Guests who get a kitchen-request “honoured” tick reorder 1.6× more.', 'Combos with a dessert raise AOV ₹96 without hurting margin.', 'Your Saturday 21:00 slot turns tables in 71 min vs 58 on weekdays.'].map((t) => <div key={t} className="flex gap-2 py-1.5 text-[13px]"><CheckCircle2 size={16} className="text-leaf-500 mt-0.5 shrink-0" />{t}</div>)}
            <div className="mt-2 flex items-center gap-2 text-[12px] text-faint"><Brain size={14} />Learning from {reconciliation.length} channels, 13,404 bills, 4 outlets <TrendingUp size={13} /></div>
          </Card>
        </div>
      </div>
    </div>
  )
}
