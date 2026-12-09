import { useEffect, useRef, useState } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ArrowDownLeft, ArrowUpRight, Check, Disc3, Gift, MessageCircle, Phone, Plus, Search, Send, ShoppingBasket, Sparkles, Target, Ticket, Trash2, Users, Wallet, Filter, Clock, Smartphone, Truck } from 'lucide-react'
import { Advisor, Badge, Card, Confetti, CountUp, Drawer, Field, KV, PageHeader, Segmented, Stat, Status, Toggle, Avatar, art, toast, fills, type Fill } from '@/components/ui'
import { Tip, axisProps, gridProps } from '@/components/charts'
import { customers } from '@/data/mock'
import { deals as seedDeals, events, firstTime, milestones, scratchPrizes, segments, spinPrizes, walletTx, type Deal } from '@/data/more'
import { cn, compact, rupee } from '@/lib/utils'

/* ═════════════ First-time offers ═════════════ */
export function FirstTime() {
  const [list, setList] = useState(firstTime)
  return (
    <div>
      <PageHeader eyebrow="Growth · new users" title="First-time Offers" sticker="u_gift.png" sub="The welcome deal a new guest sees on their first order. Auto-applies at checkout; one per phone number and device." actions={<button className="btn btn-primary"><Plus size={15} />New first-time offer</button>} />
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 mb-5 stagger">
        <Stat fill="gold" label="New guests (30d)" value={<CountUp value={2013} />} delta={18.2} /><Stat fill="leaf" label="Used welcome offer" value="69%" /><Stat fill="sky" label="Cost per new guest" value="₹108" delta={-6.4} /><Stat fill="pink" label="Came back for 2nd order" value="41%" delta={5.2} hint="within 30 days" />
      </div>
      <div className="grid xl:grid-cols-[1.4fr_1fr] gap-5">
        <Card pad={false}><table className="tbl w-full"><thead><tr><th>Offer</th><th>Reward</th><th>Min order</th><th>Payment</th><th>Auto</th><th>Redeemed</th><th>2nd order</th><th>Status</th></tr></thead>
          <tbody>{list.map((f) => <tr key={f.id}><td className="font-semibold">{f.name}</td><td>{f.reward}</td><td className="num">{f.min ? rupee(f.min) : '—'}</td><td><Badge tone="gray">{f.payment}</Badge></td><td><Toggle size="sm" on={f.auto} onChange={(v) => setList((l) => l.map((x) => (x.id === f.id ? { ...x, auto: v } : x)))} /></td><td className="num">{f.redeemed.toLocaleString('en-IN')}</td><td className="num font-bold">{f.conv ? `${f.conv}%` : '—'}</td><td><Status s={f.status} /></td></tr>)}</tbody></table></Card>
        <Card title="What the guest sees" className="kraft">
          <div className="mx-auto w-[260px] rounded-[28px] bg-[#17110E] p-2"><div className="rounded-[22px] paper p-4 h-[300px] relative overflow-hidden">
            <div className="font-display font-bold text-[22px] leading-tight">Pehli baar? <span className="text-brand-500">Swagat hai!</span></div>
            <div className="mt-3 rounded-xl bg-brand-500 text-white p-3 border-[1.5px] border-edge shadow-hard"><div className="font-display font-bold text-[28px] leading-none">₹125 OFF</div><div className="text-[12px] mt-1">on your first order above ₹399 · auto-applied</div></div>
            <img src={art('chotu_party.webp')} alt="" className="absolute -right-2 bottom-0 w-32 animate-floaty" />
            <div className="absolute left-4 bottom-4 text-[11px] font-semibold">Valid 7 days after sign-up</div>
          </div></div>
        </Card>
      </div>
    </div>
  )
}

/* ═════════════ Cart milestones ═════════════ */
export function CartMilestones() {
  const [cart, setCart] = useState(640)
  const max = 1600
  return (
    <div>
      <PageHeader eyebrow="Growth · bigger baskets" title="Cart Milestones" sticker="u_crown.png" sub="A progress bar in the cart that unlocks rewards as the basket grows. Shown with confetti in the app's floating cart pill." actions={<button className="btn btn-primary"><Plus size={15} />Add milestone</button>} />
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 mb-5 stagger">
        <Stat fill="gold" label="Avg cart (online)" value="₹712" delta={11.8} hint="since milestones" /><Stat fill="leaf" label="Carts that hit a milestone" value="48%" /><Stat fill="sky" label="Extra revenue (30d)" value="₹3.1L" /><Stat fill="pink" label="Reward cost" value="₹62K" hint="ROI 5.0×" />
      </div>
      <Card title="Live preview" sub="Drag the cart value to see what the guest sees" className="mb-5">
        <div className="relative pt-10 pb-2 px-2">
          <div className="h-5 rounded-full bg-sunken border-[1.5px] border-edge overflow-hidden"><div className="h-full bg-brand-500 transition-all duration-300 relative overflow-hidden" style={{ width: `${(cart / max) * 100}%` }}><span className="absolute inset-0 shine-on" /></div></div>
          {milestones.map((m) => { const hit = cart >= m.min; return (
            <div key={m.id} className="absolute top-0 -translate-x-1/2 flex flex-col items-center" style={{ left: `${(m.min / max) * 100}%` }}>
              <span className={cn('w-9 h-9 rounded-full border-[1.5px] border-edge grid place-items-center transition-all', hit ? 'bg-haldi-400 scale-110 animate-wiggle' : 'bg-surface')}>{hit ? <Check size={16} /> : <Gift size={15} />}</span>
              <span className="text-[10.5px] font-bold mt-9 whitespace-nowrap">₹{m.min}</span>
            </div>
          ) })}
          <input type="range" min={0} max={max} value={cart} onChange={(e) => setCart(+e.target.value)} className="w-full mt-8 accent-brand-500" />
          <div className="text-center font-display font-bold text-[20px]">Cart ₹{cart} · {(() => { const nx = milestones.find((m) => m.min > cart); return nx ? <span>add <span className="text-brand-500">₹{nx.min - cart}</span> more for {nx.name}</span> : <span className="text-leaf-600">everything unlocked! 🎉</span> })()}</div>
        </div>
      </Card>
      <Card pad={false}><table className="tbl w-full"><thead><tr><th>Milestone</th><th>Min cart</th><th>Reward</th><th>Applies to</th><th>Stackable</th><th>Reached</th><th>AOV uplift</th><th>Status</th></tr></thead><tbody>{milestones.map((m) => <tr key={m.id}><td className="font-semibold flex items-center gap-2"><ShoppingBasket size={15} className="text-brand-500" />{m.name}</td><td className="num font-bold">₹{m.min}</td><td>{m.reward}</td><td>{m.applies}</td><td>{m.stack ? <Badge tone="green">Yes</Badge> : <Badge tone="gray">No</Badge>}</td><td className="num">{m.reached.toLocaleString('en-IN')}</td><td className="num font-bold text-leaf-600">{m.uplift ? `+${m.uplift}%` : '—'}</td><td><Status s={m.status} /></td></tr>)}</tbody></table></Card>
    </div>
  )
}

/* ═════════════ Spin & Win ═════════════ */
export function SpinWin() {
  const [prizes, setPrizes] = useState(spinPrizes)
  const [rot, setRot] = useState(0)
  const [spinning, setSpinning] = useState(false)
  const [won, setWon] = useState<string | null>(null)
  const total = prizes.reduce((a, p) => a + p.win, 0)
  const seg = 360 / prizes.length
  const spin = () => {
    if (spinning) return
    let x = Math.random() * total, idx = 0
    for (let i = 0; i < prizes.length; i++) { x -= prizes[i].win; if (x <= 0) { idx = i; break } }
    const target = 360 * 5 + (360 - (idx * seg + seg / 2))
    setWon(null); setSpinning(true); setRot((r) => r - (r % 360) + target)
    setTimeout(() => { setSpinning(false); setWon(prizes[idx].label) }, 3600)
  }
  const grad = prizes.map((p, i) => `${p.color} ${i * seg}deg ${(i + 1) * seg}deg`).join(',')
  return (
    <div>
      <PageHeader eyebrow="Growth · games" title="Spin & Win" sticker="u_star.png" sub="“Spin the tawa” in the app. Set prizes and odds, free spins per day, guaranteed first-time rewards and milestone rules." />
      <div className="grid grid-cols-2 xl:grid-cols-5 gap-3 mb-5 stagger">
        <Stat fill="gold" label="Spins (30d)" value={<CountUp value={6596} />} delta={21} /><Stat fill="pink" label="Players" value="2,941" /><Stat fill="leaf" label="Prize → order" value="38%" hint="redeemed within 7d" /><Stat fill="sky" label="Prize cost" value="₹48K" /><Stat fill="red" label="Revenue driven" value="₹2.6L" hint="5.4× ROI" />
      </div>
      <div className="grid xl:grid-cols-[1fr_1.2fr] gap-5">
        <Card className="kraft relative overflow-hidden">
          {won && won !== 'Try again' && <Confetti />}
          <div className="grid place-items-center py-4">
            <div className="relative">
              <div className="absolute left-1/2 -top-3 -translate-x-1/2 z-10 w-0 h-0 border-l-[14px] border-r-[14px] border-t-[26px] border-l-transparent border-r-transparent border-t-[#17110E]" />
              <div className="w-[320px] h-[320px] rounded-full border-[4px] border-edge shadow-lift relative overflow-hidden" style={{ background: `conic-gradient(${grad})`, transform: `rotate(${rot}deg)`, transition: spinning ? 'transform 3.5s cubic-bezier(.17,.67,.12,1)' : 'none' }}>
                {prizes.map((p, i) => <div key={p.label} className="absolute left-1/2 top-1/2 origin-left text-[12px] font-bold text-[#17110E] whitespace-nowrap" style={{ transform: `rotate(${i * seg + seg / 2 - 90}deg) translateX(46px)` }}>{p.label}</div>)}
                {prizes.map((_, i) => <div key={i} className="absolute left-1/2 top-0 h-1/2 w-[2px] bg-[#17110E] origin-bottom" style={{ transform: `rotate(${i * seg}deg)` }} />)}
              </div>
              <button onClick={spin} className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-20 h-20 rounded-full bg-brand-500 text-white border-[3px] border-edge shadow-hard font-display font-bold text-[20px] active:scale-95 transition">SPIN</button>
            </div>
            <div className="mt-5 h-8 font-display font-bold text-[24px]">{spinning ? 'Ghoom raha hai…' : won ? (won === 'Try again' ? 'Arre! Try again kal' : `Jeet gaye: ${won}!`) : 'Tap SPIN to test the odds'}</div>
          </div>
        </Card>
        <div className="space-y-5">
          <Card title="Prizes & odds" sub={total === 100 ? 'Odds add up to 100% ✓' : `Odds add up to ${total}% — must be 100`} pad={false}>
            <table className="tbl w-full"><thead><tr><th>Prize</th><th>Type</th><th>Win %</th><th>Won</th></tr></thead><tbody>{prizes.map((p, i) => <tr key={p.label}><td><div className="flex items-center gap-2"><span className="w-4 h-4 rounded border border-edge" style={{ background: p.color }} /><b>{p.label}</b></div></td><td><Badge tone="gray">{p.type}</Badge></td><td><input type="number" value={p.win} onChange={(e) => setPrizes((l) => l.map((x, k) => (k === i ? { ...x, win: +e.target.value } : x)))} className="input h-7 w-20" /></td><td className="num">{p.won.toLocaleString('en-IN')}</td></tr>)}</tbody></table>
          </Card>
          <Card title="Rules">
            <div className="grid sm:grid-cols-2 gap-3">
              <Field label="Free spins per user per day"><input className="input" defaultValue={1} type="number" /></Field>
              <Field label="Popup trigger"><select className="input"><option>After order is placed</option><option>On app open (once a day)</option><option>Only when a spin is available</option></select></Field>
              <Field label="Guaranteed first-time reward"><select className="input"><option>₹50 off</option><option>Free Lassi</option><option>None</option></select></Field>
              <Field label="Milestone rule"><select className="input"><option>Every 3rd order → +1 spin</option><option>Order ≥ ₹999 → +1 spin</option></select></Field>
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}

/* ═════════════ Scratch cards ═════════════ */
function ScratchPad({ prize }: { prize: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const [done, setDone] = useState(false)
  const draw = () => {
    const c = ref.current!; const x = c.getContext('2d')!
    x.globalCompositeOperation = 'source-over'
    const g = x.createLinearGradient(0, 0, c.width, c.height); g.addColorStop(0, '#C9C2B8'); g.addColorStop(0.5, '#EDE7DE'); g.addColorStop(1, '#B8AFA3')
    x.fillStyle = g; x.fillRect(0, 0, c.width, c.height)
    x.fillStyle = '#17110E'; x.font = 'bold 22px Kalam, cursive'; x.textAlign = 'center'; x.fillText('Scratch here!', c.width / 2, c.height / 2 + 8)
    setDone(false)
  }
  useEffect(draw, [prize])
  const scratch = (e: React.PointerEvent) => {
    if (e.buttons !== 1 && e.pointerType === 'mouse') return
    const c = ref.current!; const b = c.getBoundingClientRect(); const x = c.getContext('2d')!
    x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(((e.clientX - b.left) / b.width) * c.width, ((e.clientY - b.top) / b.height) * c.height, 22, 0, Math.PI * 2); x.fill()
    const d = x.getImageData(0, 0, c.width, c.height).data; let clear = 0; for (let i = 3; i < d.length; i += 64) if (d[i] === 0) clear++
    if (clear / (d.length / 64) > 0.5 && !done) { setDone(true); toast(`Revealed: ${prize}`) }
  }
  return (
    <div className="relative w-[300px] h-[180px] rounded-2xl border-[2px] border-edge overflow-hidden shadow-lift">
      <div className="absolute inset-0 block-gold grid place-items-center text-center p-4"><div><Gift size={30} className="mx-auto" /><div className="font-display font-bold text-[24px] leading-tight mt-1">{prize}</div></div></div>
      <canvas ref={ref} width={300} height={180} className={cn('absolute inset-0 w-full h-full cursor-pointer touch-none transition-opacity duration-500', done && 'opacity-0 pointer-events-none')} onPointerMove={scratch} onPointerDown={scratch} />
      {done && <Confetti n={18} />}
    </div>
  )
}
export function ScratchCards() {
  const [i, setI] = useState(0)
  return (
    <div>
      <PageHeader eyebrow="Growth · games" title="Scratch Cards" sticker="u_tag.png" sub="A scratch card after every order (or on milestones). Pick the prizes, win rates, daily limits and look." />
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 mb-5 stagger">
        <Stat fill="gold" label="Cards scratched" value={<CountUp value={7521} />} delta={16.4} /><Stat fill="leaf" label="Prizes claimed" value="74%" /><Stat fill="pink" label="Next-order rate" value="+19%" hint="vs no card" /><Stat fill="sky" label="Avg prize cost" value="₹14" />
      </div>
      <div className="grid xl:grid-cols-[auto_1fr] gap-5">
        <Card title="Try it" sub="Scratch with your mouse or finger" className="kraft">
          <div className="grid place-items-center gap-4 py-2"><ScratchPad key={i} prize={scratchPrizes[i % scratchPrizes.length].label} /><button className="btn btn-outline btn-sm" onClick={() => setI((x) => x + 1)}><Sparkles size={13} />New card</button></div>
        </Card>
        <Card title="Prizes" pad={false}><table className="tbl w-full"><thead><tr><th>Prize</th><th>Type</th><th>Win %</th><th>Won</th><th>Claimed</th></tr></thead><tbody>{scratchPrizes.map((p) => <tr key={p.label}><td className="font-semibold flex items-center gap-2"><Ticket size={15} className="text-brand-500" />{p.label}</td><td><Badge tone="gray">{p.type}</Badge></td><td className="num font-bold">{p.win}%</td><td className="num">{p.won.toLocaleString('en-IN')}</td><td><div className="flex items-center gap-2"><div className="w-20 h-2 rounded-full bg-sunken overflow-hidden border border-line"><div className="h-full bg-leaf-500" style={{ width: `${p.claimed}%` }} /></div><span className="text-[12px] num">{p.claimed}%</span></div></td></tr>)}</tbody></table>
          <div className="grid sm:grid-cols-3 gap-3 p-5"><Field label="Free cards per user / day"><input className="input" defaultValue={1} /></Field><Field label="Trigger"><select className="input"><option>After every paid order</option><option>Order ≥ ₹699</option></select></Field><Field label="Card look"><select className="input"><option>Kraft + gold foil</option><option>Festival</option></select></Field></div>
        </Card>
      </div>
    </div>
  )
}

/* ═════════════ Wallet & credits ═════════════ */
export function WalletPage() {
  const [open, setOpen] = useState<'Credit' | 'Debit' | null>(null)
  return (
    <div>
      <PageHeader eyebrow="Growth · money that stays" title="Wallet & Credits" sticker="u_tag.png" sub="Dhaba wallet balances, refunds to wallet, bonus cash with expiry, and manual credit or debit with a full audit trail."
        actions={<><button className="btn btn-outline" onClick={() => setOpen('Debit')}><ArrowUpRight size={15} />Debit user</button><button className="btn btn-primary" onClick={() => setOpen('Credit')}><ArrowDownLeft size={15} />Credit user</button></>} />
      <div className="grid grid-cols-2 xl:grid-cols-6 gap-3 mb-5 stagger">
        <Stat fill="gold" label="Total balance" value="₹4.82L" hint="liability" /><Stat fill="leaf" label="Added (30d)" value="₹2.1L" /><Stat fill="sky" label="Used (30d)" value="₹1.7L" /><Stat fill="pink" label="Refunded to wallet" value="₹38K" /><Stat fill="tang" label="Expiring in 7 days" value="₹21K" hint="reminder sent" /><Stat fill="ink" label="Expired unused" value="₹9.4K" hint="this month" />
      </div>
      <Card pad={false} title="Ledger" sub="Every movement, newest first">
        <table className="tbl w-full"><thead><tr><th>Ref</th><th>Customer</th><th>Type</th><th>Amount</th><th>Balance after</th><th>Note</th><th>Expires</th><th>By</th><th>When</th></tr></thead>
          <tbody>{walletTx.map((t) => <tr key={t.id}><td className="font-mono text-[12px]">{t.id}</td><td className="font-semibold">{t.customer}</td><td><Badge tone={t.type === 'Debit' ? 'gray' : t.type === 'Expired' ? 'red' : t.type === 'Bonus' ? 'violet' : t.type === 'Refund' ? 'amber' : 'green'}>{t.type}</Badge></td><td className={cn('num font-bold', t.type === 'Debit' || t.type === 'Expired' ? 'text-brand-600' : 'text-leaf-600')}>{t.type === 'Debit' || t.type === 'Expired' ? '−' : '+'}{rupee(t.amount)}</td><td className="num">{rupee(t.balance)}</td><td className="text-[12.5px]">{t.note}</td><td className="text-[12px]">{t.expires ?? '—'}</td><td className="text-[12px] text-sub">{t.by}</td><td className="text-[12px] text-faint">{t.when}</td></tr>)}</tbody></table>
      </Card>
      <Drawer open={!!open} onClose={() => setOpen(null)} title={`${open} user wallet`} footer={<button className="btn btn-primary" onClick={() => { toast(`Wallet ${open === 'Credit' ? 'credited' : 'debited'} · guest notified`); setOpen(null) }}>Confirm</button>}>
        <div className="space-y-4"><Field label="Phone number or user ID"><input className="input" placeholder="+91 98xxx xxxxx" /></Field><Field label="Amount (₹)"><input className="input" type="number" /></Field>{open === 'Credit' && <Field label="Valid for (days)" hint="Leave blank to use wallet settings default"><input className="input" placeholder="30" /></Field>}<Field label="Reason"><input className="input" placeholder="e.g. Correction for order AD-2481" /></Field><div className="soft p-3 text-[12px] text-sub">Logged in the audit trail with your name. Amounts over ₹1,000 need owner approval.</div></div>
      </Drawer>
    </div>
  )
}

/* ═════════════ Segments ═════════════ */
export function Segments() {
  const [conds, setConds] = useState([['Visits', '≥', '5'], ['Last order', 'more than', '45 days ago'], ['Channel', 'is', 'Own App']])
  return (
    <div>
      <PageHeader eyebrow="CRM" title="Segments" sticker="u_scribble_circle.png" sub="Build audiences from what guests actually do. Segments update every hour and plug into WhatsApp, push, offers and the app home." />
      <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4 mb-5 stagger">
        {segments.map((s) => <div key={s.id} className={cn('card card-hover p-4', fills[s.color as Fill])}><div className="flex items-start justify-between"><Users size={20} />{s.auto && <span className="chip bg-white/70 text-[#17110E] border border-edge">auto</span>}</div><div className="font-display font-bold text-[22px] mt-1 leading-tight">{s.name}</div><div className="text-[12px] opacity-80 mt-0.5">{s.rule}</div><div className="flex items-end justify-between mt-3"><div><div className="font-display font-bold text-[30px] leading-none">{s.size.toLocaleString('en-IN')}</div><div className="text-[11.5px] opacity-80">guests · AOV ₹{s.aov}</div></div><button className="btn btn-ink btn-sm" onClick={() => toast(`Campaign drafted for ${s.name}`)}><Send size={13} />Message</button></div></div>)}
      </div>
      <Card title="Segment builder" sub="All conditions must match" tone="gold">
        <div className="space-y-2">{conds.map((c, i) => <div key={i} className="flex flex-wrap items-center gap-2"><span className="w-12 text-[12px] font-bold text-sub">{i ? 'AND' : 'WHERE'}</span><select className="input w-44" defaultValue={c[0]}>{['Visits', 'Last order', 'Channel', 'Lifetime spend', 'Favourite dish', 'Pincode', 'Birthday', 'Veg-only mode', 'Wallet balance'].map((o) => <option key={o}>{o}</option>)}</select><select className="input w-32" defaultValue={c[1]}>{['≥', '≤', 'is', 'more than', 'within'].map((o) => <option key={o}>{o}</option>)}</select><input className="input w-48" defaultValue={c[2]} /><button className="btn btn-ghost btn-icon" onClick={() => setConds((x) => x.filter((_, k) => k !== i))}><Trash2 size={14} /></button></div>)}</div>
        <div className="flex flex-wrap items-center gap-3 mt-4"><button className="btn btn-outline btn-sm" onClick={() => setConds((x) => [...x, ['Lifetime spend', '≥', '₹5,000']])}><Plus size={13} />Condition</button><div className="flex-1" /><span className="font-display font-bold text-[22px]">{Math.max(40, 412 - conds.length * 60)} guests match</span><button className="btn btn-primary" onClick={() => toast('Segment saved')}><Filter size={14} />Save segment</button></div>
      </Card>
    </div>
  )
}

/* ═════════════ CRM pipeline ═════════════ */
const STAGES: Deal['stage'][] = ['Lead', 'Contacted', 'Tasting', 'Proposal', 'Won', 'Lost']
const SC: Record<string, string> = { Lead: 'bg-sky2-300', Contacted: 'bg-haldi-400', Tasting: 'bg-plum-200', Proposal: 'bg-tang-300', Won: 'bg-leaf-300', Lost: 'bg-sunken' }
export function Pipeline() {
  const [deals, setDeals] = useState(seedDeals)
  const [drag, setDrag] = useState<string | null>(null)
  return (
    <div>
      <PageHeader eyebrow="CRM · B2B & events" title="CRM Pipeline" sticker="d_truck.png" sub="Corporate lunches, party orders, weddings and monthly tiffin deals from WhatsApp and calls. Drag cards between stages." actions={<button className="btn btn-primary"><Plus size={15} />New lead</button>} />
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 mb-5 stagger">
        <Stat fill="gold" label="Open pipeline" value={compact(deals.filter((d) => !['Won', 'Lost'].includes(d.stage)).reduce((a, d) => a + d.value, 0))} /><Stat fill="leaf" label="Won this month" value={compact(deals.filter((d) => d.stage === 'Won').reduce((a, d) => a + d.value, 0))} /><Stat fill="sky" label="Win rate" value="58%" /><Stat fill="pink" label="Avg days to close" value="11" />
      </div>
      <div className="grid md:grid-cols-3 2xl:grid-cols-6 gap-3">
        {STAGES.map((s) => (
          <div key={s} className="card overflow-hidden flex flex-col min-h-[420px]" onDragOver={(e) => e.preventDefault()} onDrop={() => { if (drag) { setDeals((l) => l.map((d) => (d.id === drag ? { ...d, stage: s } : d))); toast(`Moved to ${s}`) } setDrag(null) }}>
            <div className={cn('px-3 py-2 border-b-[1.5px] border-edge flex items-center justify-between font-display font-bold text-[16px]', SC[s])}>{s}<span className="text-[12px] font-sans">{compact(deals.filter((d) => d.stage === s).reduce((a, d) => a + d.value, 0))}</span></div>
            <div className="p-2 space-y-2 flex-1 bg-sunken/40">{deals.filter((d) => d.stage === s).map((d) => (
              <div key={d.id} draggable onDragStart={() => setDrag(d.id)} className="soft bg-surface p-2.5 cursor-grab active:cursor-grabbing hover:shadow-hard transition animate-popin">
                <div className="flex items-center justify-between"><b className="text-[13px] truncate">{d.company}</b><Badge tone={d.label === 'Hot' ? 'red' : 'gray'}>{d.label}</Badge></div>
                <div className="text-[11.5px] text-faint">{d.type} · {d.name}</div>
                <div className="flex items-center justify-between mt-2"><b className="font-display text-[16px]">{compact(d.value)}</b><Avatar name={d.owner} size={22} /></div>
                <div className="text-[11px] mt-1 flex items-center gap-1 text-sub"><Clock size={11} />{d.next}</div>
              </div>
            ))}</div>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ═════════════ Customer activity ═════════════ */
const toneBg: Record<string, string> = { sky: 'bg-sky2-300', gold: 'bg-haldi-400', tang: 'bg-tang-300', pink: 'bg-plum-200', leaf: 'bg-leaf-300', red: 'bg-brand-500 text-white' }
export function CustomerActivity() {
  const [q, setQ] = useState('')
  const [c, setC] = useState(customers[1])
  const ev = events(c.id)
  const found = customers.filter((x) => q && `${x.name} ${x.phone}`.toLowerCase().includes(q.toLowerCase())).slice(0, 5)
  return (
    <div>
      <PageHeader eyebrow="CRM" title="Customer Activity" sticker="u_bell.png" sub="Look up any guest by phone and see everything they did: app opens, carts, coupons, orders, visits, games and messages." />
      <div className="card p-4 mb-5 relative"><div className="flex items-center gap-2"><Search size={17} className="text-faint" /><input value={q} onChange={(e) => setQ(e.target.value)} className="flex-1 bg-transparent outline-none text-[15px]" placeholder="Enter phone number or name…" /></div>
        {found.length > 0 && <div className="absolute left-4 right-4 top-full mt-1 card p-1 z-10">{found.map((x) => <button key={x.id} onClick={() => { setC(x); setQ('') }} className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-sunken text-left"><Avatar name={x.name} size={28} /><b className="text-[13px]">{x.name}</b><span className="text-[12px] text-faint">{x.phone}</span></button>)}</div>}
      </div>
      <div className="grid xl:grid-cols-[340px_1fr] gap-5">
        <div className="space-y-5">
          <Card className="text-center"><Avatar name={c.name} size={64} /><div className="font-display font-bold text-[24px] mt-2">{c.name}</div><div className="text-[12.5px] text-faint">{c.phone}</div><div className="flex justify-center gap-1.5 mt-2"><Badge tone="violet">{c.segment}</Badge>{c.tags.map((t) => <Badge key={t} tone="amber">{t}</Badge>)}</div>
            <div className="grid grid-cols-3 gap-2 mt-4">{[['Visits', c.visits], ['Spent', compact(c.ltv)], ['Points', c.points]].map(([k, v]) => <div key={k as string} className="soft p-2"><div className="text-[10.5px] text-faint">{k}</div><b className="font-display text-[17px]">{v}</b></div>)}</div>
            <div className="text-left mt-3"><KV k="Favourite" v={c.fav} /><KV k="Usual channel" v={c.channel} /><KV k="Birthday" v={c.birthday} /><KV k="Last seen" v={c.last} /></div>
            <div className="flex gap-2 mt-3"><button className="btn btn-outline btn-sm flex-1"><Phone size={13} />Call</button><button className="btn btn-leaf btn-sm flex-1"><MessageCircle size={13} />WhatsApp</button></div>
          </Card>
          <Advisor title="Next best action" sub={`For ${c.name.split(' ')[0]}`} items={[{ tone: 'idea', title: `Send “${c.fav}” back in stock + ₹50 off`, body: 'Has opened the app 3 times this week without ordering.', impact: '62% likely' }]} />
        </div>
        <Card title="Timeline" sub="Newest first · all devices">
          <div className="relative pl-6"><div className="absolute left-[11px] top-1 bottom-1 border-l-[2px] border-dashed border-line" />
            {ev.map((e, i) => <div key={e.id} className="relative pb-4 animate-rise" style={{ animationDelay: `${i * 30}ms` }}><span className={cn('absolute -left-6 top-0.5 w-[22px] h-[22px] rounded-full border-[1.5px] border-edge grid place-items-center', toneBg[e.tone])}>{e.type === 'order' ? <Check size={11} /> : e.type === 'visit' ? <Users size={11} /> : e.type === 'spin' ? <Disc3 size={11} /> : <Smartphone size={11} />}</span><div className="ml-2"><b className="text-[13px]">{e.text}</b><div className="text-[11.5px] text-faint">{e.when} · {e.device}</div></div></div>)}
          </div>
        </Card>
      </div>
    </div>
  )
}

