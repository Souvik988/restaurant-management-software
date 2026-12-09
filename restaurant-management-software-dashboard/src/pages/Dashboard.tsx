import { useNavigate } from 'react-router-dom'
import { Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ArrowRight, Bike, CalendarClock, ChefHat, Flame, IndianRupee, Receipt, ShoppingBag, Timer, TrendingUp, Users, Utensils, Percent, Globe2, AlertTriangle } from 'lucide-react'
import { Advisor, Badge, Card, CountUp, Meter, Stat, Sticker, Ticker, art } from '@/components/ui'
import { C, Legend, Tip, axisProps, gridProps } from '@/components/charts'
import { activity, channelMix, hourly, menu, onlineOrders, outlets, reservations, tables, tickets } from '@/data/mock'
import { engineer, stickerOf, todayAdvice } from '@/lib/brain'
import { compact, cn, rupee } from '@/lib/utils'

export default function Dashboard() {
  const nav = useNavigate()
  const occupied = tables.filter((t) => !['free', 'reserved', 'dirty'].includes(t.status)).length
  const late = tickets.filter((t) => t.age > 18).length
  const waiting = onlineOrders.filter((o) => o.status === 'new').length
  const top = [...menu].sort((a, b) => b.sold * b.price - a.sold * a.price).slice(0, 3)
  const { rows } = engineer()
  const now = new Date()
  const hour = now.getHours()
  const hi = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'

  return (
    <div className="space-y-5">
      {/* Hero band */}
      <section className="card overflow-hidden relative">
        <div className="relative grid lg:grid-cols-[1fr_auto] gap-6 px-6 pt-6 pb-5">
          <div>
            <span className="tape text-[13px]">{now.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })} · Park Street</span>
            <h1 className="font-display font-bold text-[44px] leading-none mt-3 ">{hi}, chef!</h1>
            <p className="mt-3 text-[15px] text-sub max-w-xl">Dinner rush starts in <b>2h 14m</b>. You're pacing <span className="bg-leaf-100 text-leaf-700 px-1.5 rounded font-bold">+12.4%</span> ahead of last Wednesday, and 3 things need you before then.</p>
            <div className="flex flex-wrap gap-2 mt-5">
              <button onClick={() => nav('/pos')} className="btn btn-hot btn-lg shine-on"><ShoppingBag size={17} />New order</button>
              <button onClick={() => nav('/pass')} className="btn btn-outline btn-lg"><Receipt size={17} />Open the pass</button>
              <button onClick={() => nav('/founder')} className="btn btn-ink btn-lg"><TrendingUp size={17} />Founder view</button>
            </div>
          </div>
          <div className="hidden lg:flex items-end gap-2 pr-4">
            <div className="text-right mb-6">
              <div className="text-[12.5px] font-semibold text-sub mb-1">Sales so far</div>
              <div className="font-display font-bold text-[48px] leading-none"><CountUp value={356400} fmt={(n) => rupee(n)} /></div>
              <div className="text-[12.5px] text-sub">target ₹4.2L · 85% there</div>
            </div>
            <img src={art('chotu_party.webp')} alt="" className="w-40 h-40 object-contain animate-floaty drop-shadow-[4px_6px_0_rgba(0,0,0,.25)]" />
          </div>
        </div>
        <div className="relative bg-sunken text-sub py-2 text-[12.5px] font-semibold border-t border-line">
          <Ticker items={[
            <span key="1"><span className="text-leaf-700 font-bold">LIVE</span> T6 ordered Butter Chicken ×2 · ₹938</span>,
            <span key="2">Swiggy order SW482110 accepted · ETA 24m</span>,
            <span key="3"><span className="text-chili-700 font-bold">KOT #2049</span> waiting 24 min at Curry</span>,
            <span key="4">Riya C. scratched a card · won ₹20 wallet</span>,
            <span key="5">Booking for 12 at 20:15 confirmed · Private Dining</span>,
            <span key="6"><span className="text-saffron-600">★★★★★</span> “Kosha mangsho tasted like home” · Google</span>,
            <span key="7">Hilsa at 0.8 kg · auto-86 at 0.3 kg</span>,
          ]} />
        </div>
      </section>

      {/* Live strip */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3 stagger">
        {[
          { i: Utensils, l: 'Tables occupied', v: `${occupied}/${tables.length}`, s: '52 guests · 47 avg mins', to: '/floor', c: 'bg-sunken text-sub' },
          { i: Receipt, l: 'Open KOTs', v: tickets.length, s: `${late} over 18 min`, to: '/pass', c: late > 0 ? 'bg-chili-100 text-chili-700' : 'bg-sunken text-sub', hot: late > 0 },
          { i: Timer, l: 'Avg ticket time', v: '11m 40s', s: 'target 12m', to: '/speed', c: 'bg-sky2-100 text-sky2-700' },
          { i: Globe2, l: 'Online queue', v: onlineOrders.filter((o) => ['new', 'accepted', 'preparing'].includes(o.status)).length, s: `${waiting} awaiting accept`, to: '/online', c: waiting > 0 ? 'bg-saffron-100 text-saffron-700' : 'bg-sunken text-sub', hot: waiting > 0 },
          { i: CalendarClock, l: 'Bookings tonight', v: reservations.filter((x) => x.status !== 'cancelled').length, s: '2 on waitlist', to: '/reservations', c: 'bg-sunken text-sub' },
          { i: Users, l: 'Staff on floor', v: 14, s: '1 late · 2 on break', to: '/staff/attendance', c: 'bg-sunken text-sub' },
        ].map((x) => (
          <button key={x.l} onClick={() => nav(x.to)} className="card card-hover p-3.5 text-left flex items-center gap-3 group">
            <span className={cn('w-11 h-11 rounded-xl grid place-items-center border border-line shrink-0 group-hover:animate-wiggle', x.c)}><x.i size={19} /></span>
            <span className="min-w-0">
              <span className="block text-[11.5px] text-sub font-semibold truncate">{x.l}</span>
              <span className="flex items-center gap-1.5 font-display font-bold text-[22px] leading-tight">{x.v}{x.hot && <span className="w-2 h-2 rounded-full bg-chili-500 animate-pulsedot" />}</span>
              <span className="block text-[11px] text-faint truncate">{x.s}</span>
            </span>
          </button>
        ))}
      </div>

      {/* KPI blocks */}
      <div className="grid grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6 gap-3 stagger">
        <Stat fill="gold" label="Net sales today" value={<CountUp value={356400} fmt={compact} />} delta={12.4} hint="vs last Wed" spark={hourly.map((h) => h.dineIn + h.delivery)} icon={<IndianRupee size={15} />} />
        <Stat fill="sky" label="Orders" value={<CountUp value={412} />} delta={8.1} hint="312 dine-in" spark={hourly.map((h) => h.takeaway)} icon={<ShoppingBag size={15} />} />
        <Stat fill="pink" label="Avg order value" value={<CountUp value={748} fmt={(n) => rupee(n)} />} delta={3.9} spark={[620, 680, 700, 690, 720, 740, 748]} icon={<TrendingUp size={15} />} />
        <Stat fill="leaf" label="Food cost" value="30.8%" delta={-1.2} hint="target 30%" spark={[33, 32, 31.5, 31.8, 31, 30.8]} icon={<Flame size={15} />} />
        <Stat fill="tang" label="Online share" value="38.6%" delta={4.6} hint="own app 11.9%" spark={[30, 32, 34, 33, 36, 38.6]} icon={<Bike size={15} />} />
        <Stat fill="ink" label="Discounts given" value="5.9%" delta={-0.7} hint="₹14.6K" spark={[7, 6.5, 6.8, 6.2, 6, 5.9]} icon={<Percent size={15} />} />
      </div>

      <div className="grid xl:grid-cols-[1.55fr_1fr] gap-5">
        <Card title="Sales by hour" sub="Today vs same day last week · all channels" action={<Legend items={[{ label: 'Dine-in', color: C.green }, { label: 'Delivery', color: C.gold }, { label: 'Takeaway', color: C.sky }, { label: 'Last Wed', color: C.ink, dash: true }]} />}>
          <div className="h-[300px] -ml-2">
            <ResponsiveContainer>
              <AreaChart data={hourly}>
                <defs>{[['dn', C.green], ['dl', C.gold], ['tk', C.sky]].map(([id, c]) => <linearGradient key={id} id={id} x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor={c} stopOpacity={0.55} /><stop offset="100%" stopColor={c} stopOpacity={0.05} /></linearGradient>)}</defs>
                <CartesianGrid {...gridProps} />
                <XAxis dataKey="hour" {...axisProps} /><YAxis {...axisProps} tickFormatter={(v) => compact(v)} width={56} />
                <Tooltip content={<Tip />} />
                <Area type="monotone" stackId="1" dataKey="dineIn" name="Dine-in" stroke={C.green} strokeWidth={2.5} fill="url(#dn)" />
                <Area type="monotone" stackId="1" dataKey="delivery" name="Delivery" stroke="#E8A33D" strokeWidth={2.5} fill="url(#dl)" />
                <Area type="monotone" stackId="1" dataKey="takeaway" name="Takeaway" stroke={C.sky} strokeWidth={2.5} fill="url(#tk)" />
                <Area type="monotone" dataKey="lastWeek" name="Last Wed" stroke={C.ink} strokeDasharray="5 5" strokeWidth={1.5} fill="transparent" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Advisor items={todayAdvice()} compact />
      </div>

      <div className="grid lg:grid-cols-2 xl:grid-cols-[1.2fr_1fr_1fr] gap-5">
        {/* Podium */}
        <Card title="Today's top 3" sub="By revenue · stickers from your app" className="kraft">
          <div className="flex items-end justify-center gap-3 pt-6 h-[250px]">
            {[top[1], top[0], top[2]].map((m, i) => {
              const place = [2, 1, 3][i]
              const h = [120, 160, 96][i]
              return (
                <div key={m.id} className="flex flex-col items-center w-1/3 animate-rise" style={{ animationDelay: `${i * 120}ms` }}>
                  <Sticker src={stickerOf(m) ?? art('f_thali.webp')} className={cn('w-24 h-24 -mb-3 relative z-10', place === 1 && 'w-28 h-28 animate-floaty')} />
                  <div className={cn('w-full rounded-t-xl border-[1.5px] border-edge grid place-items-start justify-center pt-3 origin-bottom animate-grow text-center', place === 1 ? 'bg-brand-100' : 'bg-sunken')} style={{ height: h }}>
                    <div><div className="font-display font-bold text-[30px] leading-none">#{place}</div><div className="text-[12px] font-bold px-1 leading-tight mt-1">{m.name}</div><div className="text-[11.5px] mt-0.5">{compact(m.sold * m.price)}</div></div>
                  </div>
                </div>
              )
            })}
          </div>
        </Card>

        <Card title="Channel mix" sub="Share of net sales, today">
          <div className="flex items-center gap-4">
            <div className="relative">
              <PieChart width={156} height={156}><Pie data={channelMix} dataKey="value" innerRadius={46} outerRadius={74} paddingAngle={2} stroke="#17110E" strokeWidth={1.5}>{channelMix.map((c) => <Cell key={c.name} fill={c.color} />)}</Pie></PieChart>
              <div className="absolute inset-0 grid place-items-center text-center pointer-events-none"><div><div className="text-[10.5px] text-faint">Net</div><div className="font-display font-bold text-[18px]">₹3.56L</div></div></div>
            </div>
            <div className="flex-1 space-y-1.5">{channelMix.map((c) => <div key={c.name} className="flex items-center gap-2 text-[12.5px]"><span className="w-3 h-3 rounded-[4px] border border-edge" style={{ background: c.color }} /><span className="flex-1">{c.name}</span><b className="num">{c.value}%</b></div>)}</div>
          </div>
          <div className="mt-4 rounded-xl block-gold p-3 text-[12.5px] flex gap-2"><Bike size={16} className="shrink-0 mt-0.5" /><span>Moving 10% of aggregator orders to your own app keeps <b>₹41K/month</b> more.</span></div>
        </Card>

        <Card title="Menu health" sub="Where every dish sits right now" action={<button onClick={() => nav('/menu/engineering')} className="btn btn-ghost btn-sm">Open <ArrowRight size={13} /></button>}>
          <div className="grid grid-cols-2 gap-2.5">
            {([['Star', 'gold', 'Protect'], ['Plowhorse', 'sky', 'Re-price'], ['Puzzle', 'pink', 'Promote'], ['Dog', 'tang', 'Fix or drop']] as const).map(([q, f, a]) => (
              <button key={q} onClick={() => nav('/menu/engineering')} className={cn('rounded-xl p-3 text-left card-hover', `block-${f}`)}>
                <div className="font-display font-bold text-[30px] leading-none">{rows.filter((r) => r.quad === q).length}</div>
                <div className="font-bold text-[13px] mt-1">{q}s</div><div className="text-[11.5px] opacity-75">{a}</div>
              </button>
            ))}
          </div>
          <div className="mt-3 flex items-center gap-3"><Meter value={72} color="#3E8B3A" /><div className="text-[12.5px]"><b>Menu score 72/100</b><div className="text-sub">+6 if you fix the 3 dogs Brain flagged</div></div></div>
        </Card>
      </div>

      <div className="grid lg:grid-cols-[1.4fr_1fr] gap-5">
        <Card title="Outlets right now" sub="Live · tap to drill in" pad={false} action={<button onClick={() => nav('/outlets')} className="btn btn-ghost btn-sm mr-5">HQ view <ArrowRight size={13} /></button>}>
          <table className="tbl w-full">
            <thead><tr><th>Outlet</th><th>Sales</th><th>Orders</th><th>Food cost</th><th>Rating</th><th>Pace</th></tr></thead>
            <tbody>{outlets.filter((o) => o.sales).map((o, i) => (
              <tr key={o.id} className="cursor-pointer" onClick={() => nav('/outlets')}>
                <td><div className="flex items-center gap-2.5"><span className={cn('w-2.5 h-2.5 rounded-full', o.status === 'open' ? 'bg-leaf-500 animate-pulseok' : 'bg-haldi-500')} /><div><div className="font-semibold">{o.name}</div><div className="text-[11.5px] text-faint">{o.type}</div></div></div></td>
                <td className="num font-bold">{compact(o.sales)}</td><td className="num">{o.orders}</td>
                <td><Badge tone={o.foodCost > 32 ? 'red' : 'green'}>{o.foodCost}%</Badge></td><td className="num">★ {o.rating}</td>
                <td className="w-40"><div className="h-2.5 rounded-full bg-sunken border border-line overflow-hidden"><div className="h-full bg-brand-500 origin-left animate-growx" style={{ width: `${[92, 78, 64, 51][i]}%` }} /></div></td>
              </tr>
            ))}</tbody>
          </table>
        </Card>
        <Card title="Watch list" sub="Actions that touched money tonight">
          <div className="space-y-2.5">
            {activity.map((a, i) => (
              <div key={i} className={cn('flex gap-3 p-2.5 rounded-xl border-[1.5px]', a.risk ? 'border-brand-300 bg-brand-50 dark:bg-brand-900/20' : 'border-transparent')}>
                {a.risk ? <AlertTriangle size={16} className="text-brand-500 mt-0.5 shrink-0" /> : <ChefHat size={16} className="text-faint mt-0.5 shrink-0" />}
                <div className="flex-1 text-[12.5px]"><b>{a.who}</b> {a.what}</div><span className="text-[11px] text-faint">{a.when}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  )
}
