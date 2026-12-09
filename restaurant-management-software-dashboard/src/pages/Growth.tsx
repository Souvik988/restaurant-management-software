import { useMemo, useState } from 'react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Plus, TicketPercent, Gift, Target, CreditCard, Clock3, Users, Copy, Pause, Play, Gem, Crown, Sparkles, Send, MessageCircle, Bot, Workflow, FileText, BarChart3, Phone, Search, Star, CornerUpLeft, Smile, Meh, Frown, Cake, Repeat, UserPlus, Wallet, Filter, Megaphone } from 'lucide-react'
import { PageHeader, Card, Badge, Status, Segmented, SearchBox, Stat, Toggle, Drawer, Field, toast, Avatar, Progress } from '@/components/ui'
import { Tip, axisProps, gridProps, C } from '@/components/charts'
import { offers, customers, reviews as seedReviews, menu, daily, type Customer } from '@/data/mock'
import { cn, rupee, compact, num } from '@/lib/utils'

/* ═════════════════════════ Offers & Coupons ═════════════════════════ */
const offerTypes = [
  { t: 'Percentage', icon: TicketPercent, d: '20% off up to ₹100' }, { t: 'Flat', icon: Wallet, d: '₹150 off above ₹699' },
  { t: 'BOGO', icon: Gift, d: 'Buy 1 get 1 on a category' }, { t: 'Free item', icon: Gift, d: 'Free dessert above ₹999' },
  { t: 'First-time', icon: UserPlus, d: 'Welcome offer for new guests' }, { t: 'Cart milestone', icon: Target, d: 'Unlock rewards as cart grows' },
  { t: 'Happy hours', icon: Clock3, d: 'Time-bound price drops' }, { t: 'Payment offer', icon: CreditCard, d: 'Bank / UPI / wallet tie-ups' },
]
export function Offers() {
  const [list, setList] = useState(offers)
  const [open, setOpen] = useState(false)
  const [type, setType] = useState('Percentage')
  const [tab, setTab] = useState('All offers')
  return (
    <div>
      <PageHeader eyebrow="Growth" title="Offers & Coupons" sub="Create offers once and run them on POS, own app, website and WhatsApp — with audience targeting, schedules, usage caps and live ROI."
        actions={<button className="btn btn-hot" onClick={() => setOpen(true)}><Plus size={15} />Create offer</button>}>
        <Segmented value={tab} onChange={setTab} options={['All offers', 'Cart milestones', 'Purchase limits']} />
      </PageHeader>
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-5"><Stat label="Revenue via offers (MTD)" value={compact(list.reduce((a, o) => a + o.revenue, 0))} delta={18.2} /><Stat label="Discount given" value="₹2.86L" tone="chili" hint="5.9% of sales" /><Stat label="Blended ROI" value="5.4×" tone="plum" /><Stat label="Live offers" value={list.filter((o) => o.status === 'Live').length} tone="sky" /><Stat label="Redemptions" value={num(list.reduce((a, o) => a + o.used, 0))} tone="saffron" /></div>

      {tab === 'All offers' && (
        <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-4 gap-4">
          {list.map((o) => (
            <div key={o.id} className={cn('card overflow-hidden', o.status === 'Ended' && 'opacity-60')}>
              <div className="relative p-4 bg-gradient-to-br from-brand-800 to-brand-600 text-white">
                <div className="absolute -right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-surface" /><div className="absolute -left-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-surface" />
                <div className="flex items-center justify-between"><span className="font-mono text-[15px] font-bold tracking-wider">{o.code}</span><button onClick={() => toast('Code copied')} className="opacity-70 hover:opacity-100"><Copy size={14} /></button></div>
                <div className="font-display text-[17px] font-semibold mt-1">{o.title}</div>
                <div className="text-[11.5px] opacity-75 mt-1">{o.type} · ends {o.ends}</div>
              </div>
              <div className="p-4 border-t border-dashed border-line">
                <div className="flex items-center justify-between text-[12px] mb-1.5"><span className="text-sub">{num(o.used)} used{o.limit ? ` of ${num(o.limit)}` : ''}</span><Status s={o.status} /></div>
                {o.limit > 0 && <Progress value={(o.used / o.limit) * 100} className="mb-3" />}
                <div className="grid grid-cols-2 gap-2 text-center mb-3">
                  <div className="rounded-lg bg-sunken py-1.5"><div className="text-[10.5px] text-faint">Revenue</div><div className="font-semibold text-[13px] num">{compact(o.revenue)}</div></div>
                  <div className="rounded-lg bg-sunken py-1.5"><div className="text-[10.5px] text-faint">ROI</div><div className={cn('font-semibold text-[13px] num', o.roi > 5 ? 'text-brand-600' : '')}>{o.roi}×</div></div>
                </div>
                <div className="flex items-center gap-1 flex-wrap">{o.channels.map((c) => <Badge key={c} className="h-5 text-[10.5px]">{c}</Badge>)}
                  <button className="ml-auto btn btn-ghost btn-sm btn-icon" onClick={() => setList((l) => l.map((x) => (x.id === o.id ? { ...x, status: x.status === 'Live' ? 'Paused' : 'Live' } : x)))}>{o.status === 'Live' ? <Pause size={14} /> : <Play size={14} />}</button></div>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'Cart milestones' && (
        <Card title="Cart milestones (own app & website)" sub="Progress bar in cart nudges guests to add more">
          <div className="relative py-10 px-6">
            <div className="h-2 rounded-full bg-sunken"><div className="h-2 rounded-full bg-gradient-to-r from-brand-500 to-chili-500 w-[62%]" /></div>
            {[[499, 'Free delivery', 25], [799, 'Free Mishti Doi', 50], [999, '₹100 off', 75], [1499, 'Free Biryani upgrade', 100]].map(([v, l, p]) => (
              <div key={l as string} className="absolute top-4 -translate-x-1/2 text-center" style={{ left: `calc(24px + (100% - 48px) * ${(p as number) / 100})` }}><div className="w-4 h-4 mx-auto rounded-full bg-surface border-4 border-brand-500 mt-[22px]" /><div className="text-[12px] font-semibold mt-2">{rupee(v as number)}</div><div className="text-[11px] text-sub whitespace-nowrap">{l}</div></div>
            ))}
          </div>
          <p className="text-[12.5px] text-sub mt-8">Since launch: AOV on app +₹118 · 41% of carts cross at least one milestone.</p>
        </Card>
      )}

      {tab === 'Purchase limits' && (
        <Card pad={false} title="Purchase limits" sub="Cap quantities per order to protect limited items & prevent offer abuse">
          <table className="tbl w-full"><thead><tr><th>Rule</th><th>Applies to</th><th>Limit</th><th>Channel</th><th>Active</th></tr></thead>
            <tbody>{[['Shorshe Ilish per order', 'Item', '2', 'All'], ['BOGO Biryani per phone/day', 'Offer', '1', 'Own App'], ['Happy hour drinks per guest', 'Offer', '4', 'Dine-in'], ['Free dessert per account/week', 'Reward', '1', 'Own App, Website']].map((r) => <tr key={r[0]}><td className="font-medium">{r[0]}</td><td>{r[1]}</td><td className="num">{r[2]}</td><td className="text-sub">{r[3]}</td><td><Toggle size="sm" on /></td></tr>)}</tbody></table>
        </Card>
      )}

      <Drawer open={open} onClose={() => setOpen(false)} title="Create offer" sub="Preview updates live" width={620}
        footer={<><button className="btn btn-ghost" onClick={() => setOpen(false)}>Save draft</button><button className="btn btn-hot" onClick={() => { setOpen(false); toast('Offer is live on 4 channels') }}>Publish offer</button></>}>
        <div className="eyebrow mb-2">1 · Offer type</div>
        <div className="grid grid-cols-4 gap-2 mb-5">{offerTypes.map((o) => <button key={o.t} onClick={() => setType(o.t)} className={cn('p-3 rounded-xl border text-left transition', type === o.t ? 'border-brand-600 bg-brand-50 dark:bg-brand-900/40 ring-4 ring-brand-500/10' : 'border-line hover:bg-sunken')}><o.icon size={16} className="text-brand-600" /><div className="text-[12.5px] font-semibold mt-1.5">{o.t}</div><div className="text-[10.5px] text-faint leading-snug">{o.d}</div></button>)}</div>
        <div className="eyebrow mb-2">2 · Rules</div>
        <div className="grid grid-cols-3 gap-3 mb-5"><Field label="Coupon code"><input className="input font-mono uppercase" defaultValue="WEEKEND20" /></Field><Field label="Discount"><input className="input" defaultValue="20%" /></Field><Field label="Max discount"><input className="input" defaultValue="₹120" /></Field><Field label="Min order"><input className="input" defaultValue="₹599" /></Field><Field label="Uses per guest"><input className="input" defaultValue="1" /></Field><Field label="Total budget"><input className="input" defaultValue="₹50,000" /></Field></div>
        <div className="eyebrow mb-2">3 · Who & where</div>
        <div className="grid grid-cols-2 gap-3 mb-3"><Field label="Audience"><select className="input"><option>Everyone</option><option>New guests</option><option>At-risk (60+ days)</option><option>Champions</option><option>Birthday this week</option></select></Field><Field label="Outlets"><select className="input"><option>All outlets</option><option>Park Street</option></select></Field></div>
        <div className="flex flex-wrap gap-2 mb-5">{['POS / Dine-in', 'Own App', 'Website', 'WhatsApp', 'Takeaway'].map((c, i) => <label key={c} className="flex items-center gap-2 h-9 px-3 rounded-lg border border-line text-[12.5px]"><input type="checkbox" defaultChecked={i < 3} className="accent-brand-600" />{c}</label>)}</div>
        <div className="eyebrow mb-2">4 · Schedule</div>
        <div className="grid grid-cols-3 gap-3"><Field label="Starts"><input type="date" className="input" defaultValue="2026-12-12" /></Field><Field label="Ends"><input type="date" className="input" defaultValue="2026-12-31" /></Field><Field label="Days & time"><select className="input"><option>Fri–Sun, all day</option><option>Daily 15:00–18:00</option></select></Field></div>
      </Drawer>
    </div>
  )
}

/* ═════════════════════════ Loyalty & Wallet ═════════════════════════ */
export function Loyalty() {
  const [tab, setTab] = useState('Program')
  return (
    <div>
      <PageHeader eyebrow="Growth" title="Loyalty & Wallet" sub="Points, tiers, prepaid wallet, cashback and gamified rewards (Spin & Win, Scratch cards) — shared across dine-in, app and website."
        actions={<button className="btn btn-primary"><Sparkles size={15} />Program settings</button>}>
        <Segmented value={tab} onChange={setTab} options={['Program', 'Wallet & Refunds', 'Spin & Win', 'Scratch Card']} />
      </PageHeader>
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-5"><Stat label="Members" value="18,420" delta={6.4} /><Stat label="Repeat rate" value="46%" delta={3.2} tone="plum" /><Stat label="Points liability" value="₹3.1L" tone="saffron" /><Stat label="Wallet balance" value="₹5.8L" hint="prepaid" tone="sky" /><Stat label="Member AOV uplift" value="+22%" tone="chili" /></div>

      {tab === 'Program' && (
        <div className="grid grid-cols-1 xl:grid-cols-[1fr_380px] gap-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[['Spice', 'from-[#8a6a3c] to-[#c7a06a]', '0+ visits', '5% back in points', 11240], ['Saffron', 'from-saffron-600 to-saffron-400', '6+ visits / ₹8K', '8% back · free dessert on birthday', 5820], ['Royal Bengal', 'from-brand-900 to-brand-600', '15+ visits / ₹25K', '12% back · priority table · chef’s tasting', 1360]].map(([n, g, req, perks, m], i) => (
              <div key={n as string} className="card overflow-hidden">
                <div className={cn('h-32 p-4 bg-gradient-to-br text-white flex flex-col justify-between', g)}><div className="flex justify-between"><Crown size={20} /><span className="text-[11px] opacity-80">TIER {i + 1}</span></div><div><div className="font-display text-[22px] font-semibold">{n}</div><div className="text-[11.5px] opacity-80">{req}</div></div></div>
                <div className="p-4 text-[12.5px]"><div className="text-sub">{perks}</div><div className="mt-3 font-semibold num">{num(m as number)} members</div></div>
              </div>
            ))}
            <Card title="Earn & burn rules" className="md:col-span-3">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-[12.5px]">{[['Earn', '₹100 = 5 pts'], ['Redeem', '1 pt = ₹1'], ['Min redeem', '200 pts'], ['Max per bill', '20% of bill'], ['Expiry', '12 months'], ['Birthday bonus', '200 pts'], ['Referral', '150 pts each'], ['Review bonus', '50 pts']].map(([a, b]) => <div key={a} className="rounded-xl bg-sunken p-3"><div className="text-faint">{a}</div><div className="font-semibold mt-0.5">{b}</div></div>)}</div>
            </Card>
          </div>
          <Card title="Top members">{customers.filter((c) => c.segment === 'Champion' || c.segment === 'Loyal').slice(0, 7).map((c) => <div key={c.id} className="flex items-center gap-3 py-2.5 border-t border-line first:border-0"><Avatar name={c.name} size={32} /><div className="flex-1 min-w-0"><div className="text-[13px] font-medium">{c.name}</div><div className="text-[11.5px] text-faint">{c.visits} visits · LTV {compact(c.ltv)}</div></div><Badge tone="amber"><Gem size={11} />{num(c.points)}</Badge></div>)}</Card>
        </div>
      )}

      {tab === 'Wallet & Refunds' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <Card title="Wallet settings">{[['Allow wallet top-up', true], ['Top-up bonus: ₹2,000 → ₹2,200', true], ['Refunds go to wallet by default', true], ['Wallet usable at all outlets', true], ['Allow transfer between users', false]].map(([l, on]) => <div key={l as string} className="flex items-center justify-between py-3 border-t border-line first:border-0 text-[13px]"><span>{l as string}</span><Toggle on={on as boolean} /></div>)}</Card>
          <Card title="Refund requests" pad={false}><table className="tbl w-full"><thead><tr><th>Order</th><th>Reason</th><th className="!text-right">Amount</th><th /></tr></thead><tbody>{[['SR482910', 'Item missing (raita)', 59], ['ZM118302', 'Cold food', 429], ['SR482611', 'Wrong item', 349]].map((r) => <tr key={r[0] as string}><td className="font-mono">{r[0]}</td><td className="text-sub">{r[1]}</td><td className="text-right num">{rupee(r[2] as number)}</td><td><div className="flex gap-1 justify-end"><button className="btn btn-primary btn-sm" onClick={() => toast('Refunded to wallet')}>To wallet</button><button className="btn btn-ghost btn-sm">Reject</button></div></td></tr>)}</tbody></table></Card>
        </div>
      )}

      {tab === 'Spin & Win' && (
        <div className="grid grid-cols-1 lg:grid-cols-[380px_1fr] gap-5">
          <Card title="Wheel preview">
            <div className="relative w-[300px] h-[300px] mx-auto">
              <svg viewBox="-100 -100 200 200" className="w-full h-full animate-[spin_18s_linear_infinite]">
                {['₹50 off', 'Free Doi', '2× pts', 'Try again', '₹100 off', 'Free naan', '10% off', 'Jackpot'].map((l, i, a) => {
                  const a0 = (i / a.length) * Math.PI * 2, a1 = ((i + 1) / a.length) * Math.PI * 2
                  return <g key={l}><path d={`M0 0 L${Math.cos(a0) * 95} ${Math.sin(a0) * 95} A95 95 0 0 1 ${Math.cos(a1) * 95} ${Math.sin(a1) * 95} Z`} fill={i % 2 ? '#184F39' : '#E5462A'} stroke="#FBF7EC" strokeWidth="1.5" /><text x={Math.cos((a0 + a1) / 2) * 60} y={Math.sin((a0 + a1) / 2) * 60} fill="#fff" fontSize="9" fontWeight="700" textAnchor="middle" dominantBaseline="middle" transform={`rotate(${((a0 + a1) / 2) * 57.3 + 90} ${Math.cos((a0 + a1) / 2) * 60} ${Math.sin((a0 + a1) / 2) * 60})`}>{l}</text></g>
                })}
                <circle r="16" fill="#FBF7EC" />
              </svg>
              <div className="absolute left-1/2 -top-1 -translate-x-1/2 w-0 h-0 border-l-[10px] border-r-[10px] border-t-[18px] border-l-transparent border-r-transparent border-t-ink" />
            </div>
          </Card>
          <Card pad={false} title="Prizes & odds" sub="Shown after orders above ₹499 on app">
            <table className="tbl w-full"><thead><tr><th>Prize</th><th>Odds</th><th>Daily cap</th><th>Won today</th><th>Active</th></tr></thead><tbody>{[['₹50 off next order', '30%', 200, 41], ['Free Mishti Doi', '20%', 100, 22], ['2× loyalty points', '20%', '—', 19], ['Try again', '15%', '—', 14], ['₹100 off', '8%', 40, 6], ['Free butter naan', '6%', 80, 8], ['Jackpot: dinner for 2', '1%', 1, 0]].map((r) => <tr key={r[0] as string}><td className="font-medium">{r[0]}</td><td className="num">{r[1]}</td><td className="num">{r[2]}</td><td className="num">{r[3]}</td><td><Toggle size="sm" on /></td></tr>)}</tbody></table>
          </Card>
        </div>
      )}

      {tab === 'Scratch Card' && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">{['₹75 cashback', 'Better luck', 'Free Gulab Jamun', '15% off'].map((p, i) => <div key={p} className={cn('aspect-[4/5] rounded-2xl p-4 flex flex-col justify-end text-white shadow-lift', i === 1 ? 'bg-[repeating-linear-gradient(45deg,#9aa39d,#9aa39d_8px,#b7beb9_8px,#b7beb9_16px)]' : 'bg-gradient-to-br from-chili-500 to-saffron-400')}><Sparkles /><div className="font-display text-[20px] font-semibold mt-2">{i === 1 ? 'Scratch me' : p}</div><div className="text-[11.5px] opacity-80">{i === 1 ? 'Unrevealed' : 'Won by 128 guests'}</div></div>)}</div>
      )}
    </div>
  )
}

/* ═════════════════════════ WhatsApp & Campaigns ═════════════════════════ */
const chats = customers.slice(0, 9).map((c, i) => ({ c, last: ['Is the terrace open tonight?', 'Thanks! Food was amazing 🙏', 'Can I change my order address?', 'Do you have Jain options?', 'Booking for 6 at 8:30?', 'Where is my order?', 'Need invoice with GST', 'Got the coupon, thanks', 'Is biryani available now?'][i], t: `${i * 7 + 2}m`, unread: i % 3 === 0 ? (i % 4) + 1 : 0, label: ['Booking', 'Feedback', 'Order', 'Menu', 'Booking', 'Order', 'Invoice', 'Promo', 'Menu'][i] }))
export function Campaigns() {
  const [tab, setTab] = useState('Inbox')
  const [sel, setSel] = useState(chats[0])
  return (
    <div>
      <PageHeader eyebrow="Growth" title="WhatsApp & Campaigns" sub="Shared team inbox, broadcast campaigns, approved templates, automations and an auto-reply bot that takes bookings and orders."
        actions={<button className="btn btn-hot"><Megaphone size={15} />New campaign</button>}>
        <Segmented value={tab} onChange={setTab} options={[{ value: 'Inbox', label: <span className="flex items-center gap-1.5"><MessageCircle size={14} />Inbox</span> }, { value: 'Campaigns', label: 'Campaigns' }, { value: 'Automations', label: 'Automations' }, { value: 'Templates', label: 'Templates' }, { value: 'Bot', label: 'Auto-reply bot' }]} />
      </PageHeader>

      {tab === 'Inbox' && (
        <div className="card overflow-hidden grid grid-cols-[320px_1fr_280px] h-[640px]">
          <div className="border-r border-line flex flex-col">
            <div className="p-3 border-b border-line"><SearchBox value="" onChange={() => {}} placeholder="Search chats" /></div>
            <div className="flex-1 overflow-y-auto">{chats.map((ch) => (
              <button key={ch.c.id} onClick={() => setSel(ch)} className={cn('w-full flex gap-3 px-3 py-3 text-left border-b border-line/60', sel.c.id === ch.c.id ? 'bg-brand-50 dark:bg-brand-900/30' : 'hover:bg-sunken')}>
                <Avatar name={ch.c.name} size={38} />
                <div className="flex-1 min-w-0"><div className="flex justify-between"><span className="text-[13px] font-semibold truncate">{ch.c.name}</span><span className="text-[11px] text-faint">{ch.t}</span></div><div className="flex items-center gap-2"><span className="text-[12px] text-sub truncate flex-1">{ch.last}</span>{ch.unread > 0 && <span className="w-5 h-5 rounded-full bg-brand-600 text-white text-[10.5px] grid place-items-center font-bold">{ch.unread}</span>}</div><Badge className="h-[18px] text-[10px] mt-1">{ch.label}</Badge></div>
              </button>
            ))}</div>
          </div>
          <div className="flex flex-col bg-[#efeae2] dark:bg-[#0d1410]">
            <div className="h-14 px-4 flex items-center gap-3 bg-surface border-b border-line"><Avatar name={sel.c.name} size={32} /><div className="flex-1"><div className="text-[13px] font-semibold">{sel.c.name}</div><div className="text-[11px] text-faint">{sel.c.phone} · assigned to Ananya</div></div><button className="btn btn-ghost btn-icon"><Phone size={16} /></button></div>
            <div className="flex-1 overflow-y-auto p-5 space-y-2.5 text-[13px]">
              <div className="max-w-[70%] rounded-xl rounded-tl-sm bg-white dark:bg-surface px-3 py-2 shadow-sm">{sel.last}<div className="text-[10px] text-faint text-right">21:3{sel.t.length}</div></div>
              <div className="max-w-[70%] ml-auto rounded-xl rounded-tr-sm bg-[#d9fdd3] dark:bg-brand-800 px-3 py-2 shadow-sm">Hi {sel.c.name.split(' ')[0]}! 👋 Yes, we can help with that. Give us a moment.<div className="text-[10px] text-faint text-right">21:3{sel.t.length} ✓✓</div></div>
              <div className="mx-auto w-fit text-[11px] text-faint bg-white/70 dark:bg-surface rounded-md px-2 py-0.5">Bot handed over to team</div>
            </div>
            <div className="p-3 bg-surface border-t border-line flex gap-2"><div className="flex gap-1">{['Menu link', 'Book table', 'Coupon'].map((q) => <button key={q} className="h-9 px-2.5 rounded-lg border border-line text-[12px] text-sub">{q}</button>)}</div><input className="input h-9 flex-1" placeholder="Type a reply…" /><button className="btn btn-primary btn-icon"><Send size={15} /></button></div>
          </div>
          <div className="border-l border-line p-4 overflow-y-auto">
            <div className="text-center"><Avatar name={sel.c.name} size={56} /><div className="font-semibold mt-2">{sel.c.name}</div><Badge tone="green" className="mt-1">{sel.c.segment}</Badge></div>
            <div className="grid grid-cols-2 gap-2 mt-4 text-center text-[12px]">{[['Visits', sel.c.visits], ['LTV', compact(sel.c.ltv)], ['Points', num(sel.c.points)], ['Last', sel.c.last]].map(([l, v]) => <div key={l as string} className="rounded-lg bg-sunken py-2"><div className="text-faint text-[11px]">{l}</div><div className="font-semibold">{v}</div></div>)}</div>
            <div className="eyebrow mt-5 mb-2">Favourite</div><div className="text-[13px]">{sel.c.fav}</div>
            <div className="eyebrow mt-4 mb-2">Birthday</div><div className="text-[13px] flex items-center gap-1.5"><Cake size={13} />{sel.c.birthday}</div>
          </div>
        </div>
      )}

      {tab === 'Campaigns' && (
        <Card pad={false}><table className="tbl w-full"><thead><tr><th>Campaign</th><th>Audience</th><th>Channel</th><th className="!text-right">Sent</th><th className="!text-right">Read</th><th className="!text-right">Clicked</th><th className="!text-right">Orders</th><th className="!text-right">Revenue</th><th>Status</th></tr></thead>
          <tbody>{[['Winter menu launch', 'All opted-in', 'WhatsApp', 12400, 78, 21, 612, 384000, 'Sent'], ['We miss you — ₹200 off', 'At risk 60d+', 'WhatsApp', 2310, 71, 14, 96, 64200, 'Sent'], ['Birthday week treat', 'Birthday this week', 'WhatsApp + SMS', 184, 88, 40, 41, 52100, 'Live'], ['Biryani Tuesday', 'Biryani lovers', 'Push', 8800, 34, 9, 268, 189300, 'Scheduled'], ['New Year’s Eve gala', 'Champions + Loyal', 'WhatsApp', 3200, 0, 0, 0, 0, 'Draft']].map((r) => (
            <tr key={r[0] as string}><td className="font-medium">{r[0]}</td><td className="text-sub">{r[1]}</td><td><Badge>{r[2]}</Badge></td><td className="text-right num">{num(r[3] as number)}</td><td className="text-right num">{r[4]}%</td><td className="text-right num">{r[5]}%</td><td className="text-right num">{r[6]}</td><td className="text-right num font-semibold">{rupee(r[7] as number)}</td><td><Status s={r[8] as string} /></td></tr>
          ))}</tbody></table></Card>
      )}

      {tab === 'Automations' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">{[[Cake, 'Birthday & anniversary', '3 days before → offer + table link', '18% conv.'], [Repeat, 'Win-back', 'No visit in 45 days → ₹150 off', '9% conv.'], [Star, 'Feedback after meal', '2h after bill → rating link', '31% reply'], [UserPlus, 'Welcome series', 'First order → 3 messages over 10 days', '22% 2nd order'], [Send, 'Order status updates', 'Accepted → out for delivery → delivered', 'Transactional'], [Gift, 'Points expiry reminder', '7 days before points expire', '14% redeem']].map(([I, t, d, s]) => {
          const Icon = I as typeof Cake
          return <Card key={t as string}><div className="flex items-start gap-3"><span className="w-10 h-10 rounded-xl bg-brand-50 dark:bg-brand-900/40 text-brand-700 dark:text-brand-200 grid place-items-center"><Icon size={18} /></span><div className="flex-1"><div className="font-semibold text-[14px]">{t as string}</div><div className="text-[12.5px] text-sub mt-0.5">{d as string}</div><Badge tone="green" className="mt-2">{s as string}</Badge></div><Toggle on /></div></Card>
        })}</div>
      )}

      {tab === 'Templates' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">{[['order_confirmed', 'Utility', 'Hi {{1}}, your order #{{2}} is confirmed and will reach you in {{3}} min.'], ['table_booked', 'Utility', 'Your table for {{1}} at {{2}} is confirmed. Reply C to cancel.'], ['winter_menu', 'Marketing', 'Nolen gur season is here 🍯 Try our new desserts — {{1}}% off this week.'], ['feedback_request', 'Utility', 'How was your meal at Apna Dhaba, {{1}}? Rate us: {{2}}'], ['ebill', 'Utility', 'Thank you for dining with us! Your bill of ₹{{1}}: {{2}}'], ['winback_200', 'Marketing', 'We miss you, {{1}}! Here’s ₹200 off: {{2}}']].map(([n, c, b]) => <Card key={n} title={<span className="font-mono text-[13px]">{n}</span>} action={<Badge tone={c === 'Marketing' ? 'violet' : 'blue'}>{c}</Badge>}><div className="rounded-xl bg-[#d9fdd3] dark:bg-brand-900/40 p-3 text-[12.5px]">{b}</div><div className="text-[11.5px] text-brand-600 mt-2 font-medium">✓ Approved by Meta</div></Card>)}</div>
      )}

      {tab === 'Bot' && (
        <Card title="Auto-reply bot" sub="Handles 62% of chats without staff" action={<Toggle on />}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">{[['“menu”, “what do you have”', 'Sends digital menu + order link'], ['“book”, “table”, “reservation”', 'Collects date, time, pax → creates booking'], ['“where is my order”', 'Looks up live order status'], ['“offer”, “discount”', 'Sends best eligible coupon'], ['“invoice”, “GST bill”', 'Sends PDF invoice'], ['Anything else / angry tone', 'Hands over to manager with priority']].map(([k, a]) => <div key={k} className="flex gap-3 p-3 rounded-xl border border-line"><Bot size={16} className="text-brand-600 mt-0.5" /><div><div className="text-[12.5px] font-mono">{k}</div><div className="text-[12.5px] text-sub">→ {a}</div></div></div>)}</div>
        </Card>
      )}
    </div>
  )
}

/* ═════════════════════════ Customers (CRM) ═════════════════════════ */
const segMeta: Record<Customer['segment'], { tone: 'green' | 'blue' | 'violet' | 'amber' | 'red' | 'gray'; d: string }> = {
  Champion: { tone: 'green', d: 'Frequent, recent, high spend' }, Loyal: { tone: 'blue', d: 'Visit often' }, Promising: { tone: 'violet', d: 'Recent, growing' },
  New: { tone: 'gray', d: 'First 30 days' }, 'At risk': { tone: 'amber', d: 'Used to come, slipping' }, Hibernating: { tone: 'red', d: 'Gone quiet 90d+' },
}
export function Customers() {
  const [q, setQ] = useState('')
  const [seg, setSeg] = useState<string>('All')
  const [sel, setSel] = useState<Customer | null>(null)
  const rows = customers.filter((c) => (seg === 'All' || c.segment === seg) && `${c.name} ${c.phone}`.toLowerCase().includes(q.toLowerCase()))
  return (
    <div>
      <PageHeader eyebrow="Growth" title="Customers" sub="One guest profile across dine-in, delivery apps, own app and website — RFM segments, preferences, allergies, visits and lifetime value."
        actions={<><button className="btn btn-outline"><Filter size={15} />Build segment</button><button className="btn btn-primary"><UserPlus size={15} />Add guest</button></>} />
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3 mb-5">
        {(Object.keys(segMeta) as Customer['segment'][]).map((s) => {
          const n = customers.filter((c) => c.segment === s).length
          return <button key={s} onClick={() => setSeg(seg === s ? 'All' : s)} className={cn('card p-3.5 text-left transition hover:shadow-lift', seg === s && 'ring-2 ring-brand-500')}><Badge tone={segMeta[s].tone} dot>{s}</Badge><div className="text-[22px] font-semibold num mt-2">{num(n * 641)}</div><div className="text-[11.5px] text-faint">{segMeta[s].d}</div></button>
        })}
      </div>
      <Card pad={false}>
        <div className="flex items-center gap-3 p-4 border-b border-line"><SearchBox value={q} onChange={setQ} placeholder="Name or phone…" className="w-72" /><span className="text-[12.5px] text-sub">{rows.length} shown · 18,420 total</span></div>
        <table className="tbl w-full"><thead><tr><th>Guest</th><th>Segment</th><th className="!text-right">Visits</th><th className="!text-right">AOV</th><th className="!text-right">Lifetime value</th><th>Last visit</th><th>Favourite</th><th>Prefers</th><th className="!text-right">Points</th></tr></thead>
          <tbody>{rows.map((c) => (
            <tr key={c.id} onClick={() => setSel(c)} className="cursor-pointer"><td><div className="flex items-center gap-2.5"><Avatar name={c.name} size={30} /><div><div className="font-medium flex items-center gap-1.5">{c.name}{c.tags.map((t) => <Badge key={t} tone="amber" className="h-[18px] text-[10px]">{t}</Badge>)}</div><div className="text-[11.5px] text-faint">{c.phone}</div></div></div></td>
              <td><Badge tone={segMeta[c.segment].tone} dot>{c.segment}</Badge></td><td className="text-right num">{c.visits}</td><td className="text-right num">{rupee(c.aov)}</td><td className="text-right num font-semibold">{rupee(c.ltv)}</td><td className="text-sub">{c.last}</td><td className="text-sub max-w-[160px] truncate">{c.fav}</td><td><Badge>{c.channel}</Badge></td><td className="text-right num">{num(c.points)}</td></tr>
          ))}</tbody></table>
      </Card>
      <Drawer open={!!sel} onClose={() => setSel(null)} title={sel?.name ?? ''} sub={sel ? `${sel.phone} · member since 2024` : ''} width={500}
        footer={<><button className="btn btn-outline"><MessageCircle size={15} />WhatsApp</button><button className="btn btn-primary"><TicketPercent size={15} />Send offer</button></>}>
        {sel && <>
          <div className="grid grid-cols-3 gap-2 mb-5">{[['Visits', sel.visits], ['LTV', compact(sel.ltv)], ['AOV', rupee(sel.aov)], ['Points', num(sel.points)], ['Birthday', sel.birthday], ['Last', sel.last]].map(([l, v]) => <div key={l as string} className="rounded-xl bg-sunken p-3"><div className="text-[11px] text-faint">{l}</div><div className="font-semibold">{v}</div></div>)}</div>
          <div className="eyebrow mb-2">Preferences & notes</div>
          <div className="flex flex-wrap gap-2 mb-5"><Badge tone="red">Allergic: peanuts</Badge><Badge>Likes window seat</Badge><Badge>Medium spice</Badge><Badge tone="green">Usually orders {sel.fav}</Badge></div>
          <div className="eyebrow mb-2">Recent orders</div>
          {menu.slice(0, 4).map((m, i) => <div key={m.id} className="flex items-center gap-3 py-2 border-t border-line text-[13px]"><span className="text-faint w-16">{['2d ago', '12d ago', '1mo ago', '2mo ago'][i]}</span><span className="flex-1">{m.name} + 2 more</span><Badge>{['Dine-in', 'Own App', 'Swiggy', 'Dine-in'][i]}</Badge><span className="num w-16 text-right">{rupee(m.price * 3)}</span></div>)}
        </>}
      </Drawer>
    </div>
  )
}

/* ═════════════════════════ Reviews & Feedback ═════════════════════════ */
export function Reviews() {
  const [list, setList] = useState(seedReviews)
  return (
    <div>
      <PageHeader eyebrow="Growth" title="Reviews & Feedback" sub="Google, Zomato, Swiggy and in-house feedback (QR on bill & packaging) in one place, with AI-drafted replies." />
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-5"><Stat label="Avg rating" value="4.5★" delta={0.1} /><Stat label="NPS" value="62" tone="plum" delta={4} /><Stat label="Reviews (30d)" value="412" tone="sky" /><Stat label="Unreplied" value={list.filter((r) => !r.replied).length} tone="chili" /><Stat label="Reply time" value="3.2h" tone="saffron" /></div>
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_340px] gap-5">
        <div className="space-y-4">{list.map((r) => (
          <div key={r.id} className="card p-5">
            <div className="flex items-center gap-3"><Avatar name={r.name} size={36} /><div className="flex-1"><div className="font-semibold text-[13.5px]">{r.name} <span className="text-faint font-normal">· {r.source} · {r.when} ago</span></div><div className="flex">{[1, 2, 3, 4, 5].map((s) => <Star key={s} size={13} className={s <= r.rating ? 'fill-saffron-400 text-saffron-400' : 'text-line'} />)}</div></div>{r.sentiment === 'positive' ? <Smile className="text-brand-500" /> : r.sentiment === 'neutral' ? <Meh className="text-saffron-500" /> : <Frown className="text-chili-500" />}</div>
            <p className="text-[13.5px] mt-3">{r.text}</p>
            {!r.replied ? (
              <div className="mt-4 rounded-xl border border-dashed border-brand-300 p-3 bg-brand-50/50 dark:bg-brand-900/20">
                <div className="flex items-center gap-1.5 text-[11.5px] font-semibold text-brand-700 dark:text-brand-300 mb-1.5"><Sparkles size={12} />AI-drafted reply</div>
                <p className="text-[13px] text-sub">{r.rating >= 4 ? `Thank you so much, ${r.name.split(' ')[0]}! We’re thrilled you enjoyed it — see you again soon at Apna Dhaba.` : `We’re really sorry, ${r.name.split(' ')[0]}. That’s not our standard — we’ve shared this with the kitchen and sent you a ₹150 credit for your next order.`}</p>
                <div className="flex gap-2 mt-3"><button className="btn btn-primary btn-sm" onClick={() => { setList((l) => l.map((x) => (x.id === r.id ? { ...x, replied: true } : x))); toast('Reply posted') }}><CornerUpLeft size={13} />Post reply</button><button className="btn btn-ghost btn-sm">Edit</button></div>
              </div>
            ) : <div className="mt-3 text-[12px] text-brand-600 font-medium">✓ Replied</div>}
          </div>
        ))}</div>
        <div className="space-y-5">
          <Card title="What guests mention">{[['Taste', 92, 'green'], ['Service speed', 71, 'amber'], ['Packaging', 84, 'green'], ['Temperature (delivery)', 58, 'red'], ['Value for money', 77, 'green'], ['Ambience', 89, 'green']].map(([l, v, t]) => <div key={l as string} className="mb-3"><div className="flex justify-between text-[12.5px] mb-1"><span>{l}</span><span className="num font-semibold">{v}% positive</span></div><Progress value={v as number} tone={t === 'red' ? 'chili' : t === 'amber' ? 'saffron' : 'brand'} /></div>)}</Card>
          <Card title="By platform">{[['Google', 4.6, 1840], ['Zomato', 4.3, 2210], ['Swiggy', 4.4, 3120], ['Own App', 4.7, 960]].map(([p, r, n]) => <div key={p as string} className="flex items-center justify-between py-2 border-t border-line first:border-0 text-[13px]"><span>{p}</span><span className="text-faint">{num(n as number)} ratings</span><b>{r}★</b></div>)}</Card>
        </div>
      </div>
    </div>
  )
}
