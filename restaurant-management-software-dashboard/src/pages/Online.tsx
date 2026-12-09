import { useMemo, useState } from 'react'
import { act, live, orderStatus, reload } from '@/lib/actions'
import { useSession } from '@/lib/session'
import { Bell, Bike, Check, Clock3, MapPin, Phone, Power, Store, Timer, X, Smartphone, Globe2, Palette, Image as ImageIcon, LayoutGrid, Megaphone, Settings2, ShoppingCart, Send, TicketPercent, Navigation, Battery, Star, Eye, Plus, GripVertical, Truck, Upload } from 'lucide-react'
import { PageHeader, Card, Badge, Status, Segmented, Stat, Toggle, Drawer, Field, toast, Avatar, Progress } from '@/components/ui'
import { onlineOrders as seed, menu, customers, type OnlineOrder } from '@/data/mock'
import { cn, rupee, compact } from '@/lib/utils'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Tip, axisProps, gridProps, C } from '@/components/charts'

export const platformStyle: Record<string, { bg: string; text: string; short: string }> = {
  Swiggy: { bg: 'bg-[#FC8019]', text: 'text-white', short: 'SW' },
  Zomato: { bg: 'bg-[#E23744]', text: 'text-white', short: 'ZO' },
  'Own App': { bg: 'bg-brand-700', text: 'text-white', short: 'APP' },
  Website: { bg: 'bg-brand-500', text: 'text-white', short: 'WEB' },
  ONDC: { bg: 'bg-plum-500', text: 'text-white', short: 'ON' },
  Magicpin: { bg: 'bg-[#5B2C83]', text: 'text-white', short: 'MP' },
}
export const PlatformMark = ({ p, size = 32 }: { p: string; size?: number }) => {
  const s = platformStyle[p] ?? { bg: 'bg-ink', text: 'text-bg', short: p.slice(0, 2) }
  return <span className={cn('rounded-lg grid place-items-center font-bold shrink-0', s.bg, s.text)} style={{ width: size, height: size, fontSize: size * 0.3 }}>{s.short}</span>
}

/* ═════════════════════════ Online Orders hub ═════════════════════════ */
const lanes: { key: OnlineOrder['status'][]; label: string; tone: string }[] = [
  { key: ['new'], label: 'New', tone: 'bg-chili-500' },
  { key: ['accepted', 'preparing'], label: 'Preparing', tone: 'bg-saffron-400' },
  { key: ['ready'], label: 'Ready for pickup', tone: 'bg-brand-500' },
  { key: ['picked'], label: 'Out for delivery', tone: 'bg-plum-500' },
]
export function OnlineOrders() {
  const { outletId } = useSession()
  const [list, setList] = useState(seed)
  const [plat, setPlat] = useState('All')
  const [sel, setSel] = useState<OnlineOrder | null>(null)
  const [online, setOnline] = useState<Record<string, boolean>>({ Swiggy: true, Zomato: true, 'Own App': true, Website: true, ONDC: true, Magicpin: false })
  const shown = list.filter((o) => plat === 'All' || o.channel === plat)
  const move = (id: string, status: OnlineOrder['status']) => { const real = (list.find((o) => o.id === id) as any)?._id; if (live() && real) act(() => orderStatus(real, ({ picked: 'out_for_delivery', delivered: 'completed' } as Record<string, string>)[status] ?? status), () => reload(outletId!, 'online')); setList((l) => l.map((o) => (o.id === id ? { ...o, status } : o))); setSel(null); toast(`Order ${id} → ${status}`) }
  const next: Partial<Record<OnlineOrder['status'], OnlineOrder['status']>> = { new: 'accepted', accepted: 'preparing', preparing: 'ready', ready: 'picked', picked: 'delivered' }

  return (
    <div>
      <PageHeader eyebrow="Online" title="Online Orders" sub="One screen for Swiggy, Zomato, ONDC, Magicpin and your own app & website. Accept, prep, hand over — and the KOT fires automatically."
        actions={<><button className="btn btn-outline"><Bell size={15} />Sound: Loud</button><button className="btn btn-outline"><Timer size={15} />Prep time: 18m</button><button className="btn btn-hot"><Power size={15} />Pause all (busy)</button></>} />

      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3 mb-5">
        {Object.keys(online).map((p) => {
          const os = list.filter((o) => o.channel === p)
          return (
            <div key={p} className={cn('card p-3.5 transition', !online[p] && 'opacity-60')}>
              <div className="flex items-center gap-2.5">
                <PlatformMark p={p} />
                <div className="flex-1 min-w-0"><div className="text-[13px] font-semibold truncate">{p}</div><div className={cn('text-[11px]', online[p] ? 'text-brand-600 dark:text-brand-300' : 'text-chili-600')}>{online[p] ? 'Accepting orders' : 'Offline'}</div></div>
                <Toggle size="sm" on={online[p]} onChange={(v) => { setOnline({ ...online, [p]: v }); toast(`${p} ${v ? 'online' : 'paused'}`, v ? 'ok' : 'hot') }} />
              </div>
              <div className="flex justify-between mt-3 text-[12px]"><span className="text-sub">{os.length} orders</span><span className="font-semibold num">{compact(os.reduce((a, o) => a + o.amount, 0))}</span></div>
            </div>
          )
        })}
      </div>

      <div className="flex items-center justify-between mb-3">
        <Segmented value={plat} onChange={setPlat} options={['All', 'Swiggy', 'Zomato', 'Own App', 'Website', 'ONDC']} />
        <span className="text-[12.5px] text-sub">Auto-accept for own app: <b className="text-ink">On</b> · Rider assignment: <b className="text-ink">Nearest free</b></span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {lanes.map((ln) => {
          const os = shown.filter((o) => ln.key.includes(o.status))
          return (
            <div key={ln.label} className="rounded-xl2 bg-sunken/70 border border-line p-2.5 min-h-[420px]">
              <div className="flex items-center gap-2 px-1.5 pb-2.5"><span className={cn('w-2 h-2 rounded-full', ln.tone)} /><span className="text-[13px] font-semibold">{ln.label}</span><span className="ml-auto text-[12px] text-faint">{os.length}</span></div>
              <div className="space-y-2.5">
                {os.map((o) => (
                  <button key={o.id} onClick={() => setSel(o)} className={cn('w-full text-left card p-3 hover:shadow-lift transition', o.status === 'new' && 'ring-2 ring-chili-400/40 animate-rise')}>
                    <div className="flex items-center gap-2.5">
                      <PlatformMark p={o.channel} size={28} />
                      <div className="flex-1 min-w-0"><div className="text-[13px] font-semibold truncate">{o.customer}</div><div className="text-[11.5px] text-faint font-mono">{o.id} · {o.placed}</div></div>
                      <span className="text-[13px] font-semibold num">{rupee(o.amount)}</span>
                    </div>
                    <div className="flex items-center gap-2 mt-2.5 text-[11.5px] text-sub">
                      <span>{o.items} items</span>·<span className="flex items-center gap-0.5"><MapPin size={11} />{o.area} {o.distance}km</span>
                      <Badge tone={o.payment === 'COD' ? 'amber' : 'gray'} className="ml-auto">{o.payment}</Badge>
                    </div>
                    {o.status === 'new' ? (
                      <div className="grid grid-cols-[1fr_auto] gap-2 mt-3">
                        <span onClick={(e) => { e.stopPropagation(); move(o.id, 'accepted') }} className="btn btn-primary btn-sm"><Check size={13} />Accept · {18}m</span>
                        <span onClick={(e) => { e.stopPropagation(); move(o.id, 'cancelled') }} className="btn btn-outline btn-sm btn-icon"><X size={13} /></span>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between mt-2.5 text-[11.5px]">
                        <span className={cn('flex items-center gap-1 font-medium', o.eta > 30 ? 'text-chili-600' : 'text-sub')}><Clock3 size={11} />{o.eta}m {o.status === 'picked' ? 'to customer' : 'elapsed'}</span>
                        {o.rider && <span className="flex items-center gap-1 text-sub"><Bike size={11} />{o.rider}</span>}
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )
        })}
      </div>

      <Drawer open={!!sel} onClose={() => setSel(null)} title={sel?.customer ?? ''} sub={`${sel?.channel} · ${sel?.id} · placed ${sel?.placed}`} width={440}
        footer={sel && next[sel.status] ? <><button className="btn btn-outline" onClick={() => toast('Customer called')}><Phone size={15} />Call</button><button className="btn btn-primary" onClick={() => move(sel.id, next[sel.status]!)}>Mark {next[sel.status]}</button></> : undefined}>
        {sel && <>
          <div className="flex gap-2 mb-5"><Status s={sel.status} /><Badge>{sel.payment}</Badge><Badge><MapPin size={11} />{sel.area} · {sel.distance} km</Badge></div>
          <div className="divide-y divide-line border border-line rounded-xl mb-5">
            {menu.slice(sel.items, sel.items + Math.min(sel.items, 4)).map((m) => <div key={m.id} className="flex items-center gap-3 px-3.5 py-2.5 text-[13px]"><span className={m.veg ? 'veg' : 'nonveg'} /><span className="flex-1">{m.name}</span><span className="num">{rupee(m.price)}</span></div>)}
          </div>
          <div className="eyebrow mb-2">Timeline</div>
          {['Placed', 'Accepted', 'KOT printed', 'Food ready', 'Rider picked up', 'Delivered'].map((s, i) => (
            <div key={s} className="flex gap-3 pb-3"><span className={cn('w-2.5 h-2.5 mt-1 rounded-full', i < 3 ? 'bg-brand-500' : 'bg-line')} /><span className="text-[13px] flex-1">{s}</span><span className="text-[12px] text-faint font-mono">{i < 3 ? `${sel.placed.split(':')[0]}:${String(+sel.placed.split(':')[1] + i * 2).padStart(2, '0')}` : '—'}</span></div>
          ))}
        </>}
      </Drawer>
    </div>
  )
}

/* ═════════════════════════ Riders & Delivery ═════════════════════════ */
const riders = [
  { name: 'Suman K.', status: 'Delivering', orders: 2, today: 14, rating: 4.8, battery: 72, x: 62, y: 38, eta: '6m' },
  { name: 'Bapi M.', status: 'Returning', orders: 0, today: 11, rating: 4.6, battery: 41, x: 28, y: 58, eta: '9m' },
  { name: 'Raju S.', status: 'At store', orders: 1, today: 9, rating: 4.9, battery: 88, x: 48, y: 50, eta: '—' },
  { name: 'Aftab A.', status: 'Delivering', orders: 1, today: 12, rating: 4.7, battery: 55, x: 75, y: 70, eta: '3m' },
  { name: 'Gopal D.', status: 'Offline', orders: 0, today: 6, rating: 4.4, battery: 12, x: 18, y: 22, eta: '—' },
]
export function Delivery() {
  return (
    <div>
      <PageHeader eyebrow="Online" title="Riders & Delivery" sub="Your own fleet for app & website orders, with 3PL fallback (Shadowfax, Porter, Pidge) when riders are busy."
        actions={<><button className="btn btn-outline"><Truck size={15} />3PL settings</button><button className="btn btn-primary"><Plus size={15} />Add rider</button></>} />
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-5">
        <Stat label="Avg delivery time" value="27m" delta={-8.2} hint="promise 35m" /><Stat label="On-time rate" value="92.4%" delta={2.1} /><Stat label="Riders active" value="4/5" tone="plum" /><Stat label="3PL used today" value="7" hint="₹612 cost" tone="saffron" /><Stat label="Delivery radius" value="7 km" hint="3 zones" tone="sky" />
      </div>
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_380px] gap-5">
        <div className="card overflow-hidden relative h-[520px]">
          <div className="absolute inset-0 bg-[#e9efe9] dark:bg-[#121a15]" />
          <svg className="absolute inset-0 w-full h-full" preserveAspectRatio="none" viewBox="0 0 100 100">
            {[[0, 30, 100, 42], [0, 70, 100, 62], [20, 0, 34, 100], [60, 0, 52, 100], [80, 0, 90, 100], [0, 12, 100, 18]].map(([a, b, c, d], i) => <line key={i} x1={a} y1={b} x2={c} y2={d} stroke="rgb(var(--surface))" strokeWidth={i % 2 ? 1.6 : 2.4} />)}
            <path d="M5 92 Q 30 80 45 88 T 98 84" stroke="#9cc3d8" strokeWidth="3.5" fill="none" opacity=".7" />
            {[18, 30, 42].map((rr, i) => <circle key={rr} cx="48" cy="50" r={rr} fill="none" stroke={['#2A7A55', '#F5B423', '#E5462A'][i]} strokeDasharray="1.2 1.2" strokeWidth=".35" />)}
            <polyline points="48,50 55,44 62,38" fill="none" stroke="#E5462A" strokeWidth=".7" strokeDasharray="1 .8" />
          </svg>
          <div className="absolute" style={{ left: '48%', top: '50%' }}><span className="-translate-x-1/2 -translate-y-1/2 absolute w-10 h-10 rounded-2xl bg-brand-700 text-white grid place-items-center shadow-lift ring-4 ring-white/70"><Store size={18} /></span></div>
          {riders.map((r) => (
            <div key={r.name} className="absolute" style={{ left: `${r.x}%`, top: `${r.y}%` }}>
              <span className={cn('-translate-x-1/2 -translate-y-1/2 absolute flex items-center gap-1.5 pl-1 pr-2.5 h-8 rounded-full shadow-lift text-[11.5px] font-semibold whitespace-nowrap', r.status === 'Offline' ? 'bg-surface text-faint' : 'bg-ink text-bg')}>
                <span className={cn('w-6 h-6 rounded-full grid place-items-center', r.status === 'Delivering' ? 'bg-chili-500' : r.status === 'Offline' ? 'bg-line' : 'bg-brand-500')}><Bike size={12} className="text-white" /></span>{r.name}
              </span>
            </div>
          ))}
          <div className="absolute left-4 bottom-4 card px-3 py-2 text-[11.5px] flex gap-3"><span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-brand-500" />Zone A 0–3km · ₹0</span><span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-saffron-400" />B 3–5km · ₹29</span><span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-chili-500" />C 5–7km · ₹49</span></div>
        </div>
        <Card title="Fleet" sub="Live GPS · auto-assign nearest free rider" pad={false}>
          <div className="px-2 pb-2">
            {riders.map((r) => (
              <div key={r.name} className="flex items-center gap-3 px-3 py-3 rounded-lg hover:bg-sunken">
                <Avatar name={r.name} size={36} />
                <div className="flex-1 min-w-0"><div className="text-[13px] font-semibold">{r.name}</div><div className="text-[11.5px] text-faint flex items-center gap-2"><span>{r.today} today</span><span className="flex items-center gap-0.5"><Star size={10} className="fill-saffron-400 text-saffron-400" />{r.rating}</span><span className={cn('flex items-center gap-0.5', r.battery < 20 && 'text-chili-600')}><Battery size={11} />{r.battery}%</span></div></div>
                <div className="text-right"><Status s={r.status === 'Delivering' ? 'picked' : r.status === 'Offline' ? 'offline' : 'active'} /><div className="text-[11px] text-faint mt-1">{r.orders ? `${r.orders} on bag · ETA ${r.eta}` : r.status}</div></div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  )
}

/* ═════════════════════════ App & Website (storefront CMS) ═════════════════════════ */
export function Storefront() {
  const [tab, setTab] = useState('Overview')
  const [theme, setTheme] = useState('#184F39')
  return (
    <div>
      <PageHeader eyebrow="Online" title="App & Website" sub="Master admin for your own food-delivery app and ordering website — branding, banners, home layout, fees, store hours, versions and legal pages."
        actions={<><button className="btn btn-outline"><Eye size={15} />Preview app</button><button className="btn btn-primary" onClick={() => toast('Published to app & website')}><Upload size={15} />Publish changes</button></>}>
        <Segmented value={tab} onChange={setTab} options={['Overview', 'Branding & Theme', 'Banners', 'Home Layout', 'Fees & Charges', 'Store Hours', 'App Versions', 'Legal Pages']} />
      </PageHeader>

      {tab === 'Overview' && (
        <div className="grid grid-cols-1 xl:grid-cols-[1fr_360px] gap-5">
          <div className="space-y-5">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <Stat label="App + web orders (MTD)" value="5,412" delta={22.4} /><Stat label="Commission saved" value="₹6.8L" hint="vs aggregators" tone="saffron" /><Stat label="Conversion" value="4.8%" delta={0.6} tone="plum" /><Stat label="App rating" value="4.7★" hint="Play + App Store" tone="sky" />
            </div>
            <Card title="Funnel · last 7 days" sub="Sessions → menu → cart → checkout → paid">
              {[['Sessions', 42810, 100], ['Viewed menu', 31220, 73], ['Added to cart', 9840, 23], ['Reached checkout', 5310, 12.4], ['Paid', 2056, 4.8]].map(([l, v, p]) => (
                <div key={l as string} className="flex items-center gap-4 py-1.5"><span className="w-36 text-[12.5px] text-sub">{l}</span><div className="flex-1 h-7 rounded-md bg-sunken overflow-hidden"><div className="h-full rounded-md bg-gradient-to-r from-brand-700 to-brand-500 flex items-center px-2 text-white text-[11.5px] font-semibold" style={{ width: `${Math.max(p as number, 6)}%` }}>{p}%</div></div><span className="w-16 text-right text-[12.5px] font-semibold num">{(v as number).toLocaleString('en-IN')}</span></div>
              ))}
            </Card>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {[[Palette, 'Branding & Theme'], [ImageIcon, 'Banners'], [LayoutGrid, 'Home Layout'], [TicketPercent, 'Fees & Charges'], [Clock3, 'Store Hours'], [Smartphone, 'App Versions'], [Globe2, 'Legal Pages'], [Megaphone, 'Push notifications']].map(([I, l]) => {
                const Icon = I as typeof Palette
                return <button key={l as string} onClick={() => setTab(l as string)} className="card p-4 text-left hover:shadow-lift transition"><Icon size={18} className="text-brand-600" /><div className="text-[13px] font-semibold mt-3">{l as string}</div><div className="text-[11.5px] text-faint">Configure →</div></button>
              })}
            </div>
          </div>
          <PhonePreview color={theme} />
        </div>
      )}

      {tab === 'Branding & Theme' && (
        <div className="grid grid-cols-1 xl:grid-cols-[1fr_360px] gap-5">
          <Card title="Brand identity">
            <div className="grid grid-cols-2 gap-4">
              <Field label="App name"><input className="input" defaultValue="Apna Dhaba" /></Field>
              <Field label="Tagline"><input className="input" defaultValue="Kolkata’s kitchen, delivered hot" /></Field>
              <Field label="Primary color"><div className="flex gap-2">{['#184F39', '#C7341B', '#1E3A8A', '#7C2D12', '#111827'].map((c) => <button key={c} onClick={() => setTheme(c)} className={cn('w-9 h-9 rounded-lg ring-offset-2 ring-offset-surface', theme === c && 'ring-2 ring-ink')} style={{ background: c }} />)}</div></Field>
              <Field label="Font"><select className="input"><option>Inter + Fraunces</option><option>Poppins</option><option>DM Sans</option></select></Field>
              <Field label="Logo" hint="SVG or PNG, 512×512"><div className="h-24 rounded-xl border border-dashed border-line grid place-items-center text-faint text-[12.5px]"><Upload size={16} />Drop logo</div></Field>
              <Field label="Splash screen"><div className="h-24 rounded-xl border border-dashed border-line grid place-items-center text-faint text-[12.5px]"><Upload size={16} />Drop image</div></Field>
            </div>
          </Card>
          <PhonePreview color={theme} />
        </div>
      )}

      {tab === 'Banners' && (
        <Card title="Home banners" sub="Drag to reorder · schedule by date, time and audience segment" action={<button className="btn btn-primary btn-sm"><Plus size={14} />New banner</button>}>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {[['Winter Feast — 25% off', 'All users', 'Live', 'from-chili-500 to-saffron-400'], ['Biryani Tuesday BOGO', 'Biryani lovers', 'Scheduled', 'from-brand-700 to-brand-400'], ['Nolen Gur is back', 'All users', 'Live', 'from-saffron-500 to-chili-400'], ['Free delivery above ₹499', 'New users', 'Live', 'from-plum-600 to-sky2-500'], ['Durga Pujo combos', 'All users', 'Ended', 'from-chili-700 to-chili-400']].map(([t, a, s, g]) => (
              <div key={t} className="rounded-xl border border-line overflow-hidden">
                <div className={cn('h-28 bg-gradient-to-br p-4 flex items-end text-white font-display text-[19px] font-semibold', g)}>{t}</div>
                <div className="flex items-center gap-2 p-3 text-[12.5px]"><GripVertical size={14} className="text-faint" /><span className="flex-1 text-sub">{a} · 2,140 clicks</span><Status s={s} /></div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {tab === 'Home Layout' && (
        <Card title="Home screen sections" sub="Turn sections on/off and reorder what customers see first">
          {['Search bar', 'Hero banners', 'Order again (personalised)', 'Category chips', 'Chef’s specials', 'Bestsellers', 'Combos under ₹399', 'Spin & Win', 'Nearby outlet switcher', 'Reviews strip'].map((s, i) => (
            <div key={s} className="flex items-center gap-3 py-3 border-t border-line first:border-0"><GripVertical size={15} className="text-faint" /><span className="flex-1 text-[13px] font-medium">{s}</span><span className="text-[12px] text-faint">{['Static', 'Carousel', 'Smart', 'Grid', 'Rail', 'Rail', 'Grid', 'Widget', 'Picker', 'Rail'][i]}</span><Toggle on={i !== 7} /></div>
          ))}
        </Card>
      )}

      {tab === 'Fees & Charges' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <Card title="Delivery fee slabs">{[['0–3 km', '₹0'], ['3–5 km', '₹29'], ['5–7 km', '₹49'], ['Surge (rain / late night)', '+₹20']].map(([a, b]) => <div key={a} className="flex items-center gap-3 py-2.5 border-t border-line first:border-0"><span className="flex-1 text-[13px]">{a}</span><input className="input w-28 text-right" defaultValue={b} /></div>)}</Card>
          <Card title="Other charges">{[['Packaging (per item)', '₹10', true], ['Platform fee', '₹5', true], ['Small cart fee (below ₹199)', '₹25', true], ['Free delivery above', '₹499', true], ['Tip presets', '₹10 · ₹20 · ₹30', true], ['COD allowed up to', '₹1,500', false]].map(([a, b, on]) => <div key={a as string} className="flex items-center gap-3 py-2.5 border-t border-line first:border-0"><span className="flex-1 text-[13px]">{a as string}</span><input className="input w-36 text-right" defaultValue={b as string} /><Toggle on={on as boolean} /></div>)}</Card>
        </div>
      )}

      {tab === 'Store Hours' && (
        <Card title="Online ordering hours" sub="Separate from dine-in hours · holiday calendar below">
          {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map((d, i) => (
            <div key={d} className="flex items-center gap-4 py-2.5 border-t border-line first:border-0"><span className="w-28 text-[13px] font-medium">{d}</span><input className="input w-28" defaultValue="11:30" /><span className="text-faint">to</span><input className="input w-28" defaultValue={i >= 4 ? '00:30' : '23:30'} /><span className="text-[12px] text-faint flex-1">{i === 1 ? 'Break 16:00–18:00' : ''}</span><Toggle on /></div>
          ))}
        </Card>
      )}

      {tab === 'App Versions' && (
        <Card title="Release control">{[['Android', '3.8.2', '3.6.0', '91% on latest'], ['iOS', '3.8.1', '3.6.0', '87% on latest'], ['Website (PWA)', '2026.12.08', '—', 'Auto']].map(([p, l, m, s]) => <div key={p} className="grid grid-cols-4 gap-4 py-3 border-t border-line first:border-0 text-[13px] items-center"><b>{p}</b><span>Latest <span className="font-mono">{l}</span></span><span>Force update below <span className="font-mono">{m}</span></span><span className="text-sub">{s}</span></div>)}</Card>
      )}

      {tab === 'Legal Pages' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">{['Privacy policy', 'Terms of service', 'Refund & cancellation', 'Shipping / delivery policy', 'About us', 'Contact', 'FSSAI licence', 'FAQ'].map((p) => <Card key={p} title={p} sub="Updated 12 Nov 2026"><button className="btn btn-outline btn-sm w-full">Edit page</button></Card>)}</div>
      )}
    </div>
  )
}

function PhonePreview({ color }: { color: string }) {
  return (
    <div className="mx-auto w-[300px]">
      <div className="rounded-[42px] bg-[#0b0b0b] p-3 shadow-2xl">
        <div className="rounded-[32px] overflow-hidden bg-white text-[#111] h-[600px] flex flex-col">
          <div className="px-5 pt-4 pb-5 text-white" style={{ background: color }}>
            <div className="flex justify-between text-[10px] opacity-80"><span>9:41</span><span>●●● 5G</span></div>
            <div className="mt-3 text-[11px] opacity-80 flex items-center gap-1"><MapPin size={10} />Deliver to · Park Circus</div>
            <div className="font-display text-[22px] font-semibold mt-1">Hungry, Riya?</div>
            <div className="mt-3 h-9 rounded-xl bg-white/95 text-[#888] text-[11.5px] flex items-center px-3">Search “kosha mangsho”…</div>
          </div>
          <div className="p-4 space-y-3 overflow-hidden">
            <div className="h-24 rounded-2xl bg-gradient-to-br from-chili-500 to-saffron-400 p-3 text-white"><div className="text-[10px] font-semibold opacity-80">WINTER FEAST</div><div className="font-display text-[19px] font-semibold leading-tight">25% off up to ₹150</div><div className="text-[10px] mt-1">Code WINTER25</div></div>
            <div className="flex gap-2 overflow-hidden">{['Biryani', 'Bengali', 'Tandoor', 'Chinese', 'Desserts'].map((c) => <span key={c} className="shrink-0 px-3 h-7 rounded-full bg-[#f3f3f0] text-[11px] grid place-items-center">{c}</span>)}</div>
            <div className="text-[13px] font-semibold">Order again</div>
            {menu.filter((m) => m.tags.includes('Bestseller')).slice(0, 3).map((m) => (
              <div key={m.id} className="flex items-center gap-3">
                <img src={`/dishes/${m.id}.jpg`} alt="" className="w-12 h-12 rounded-xl object-cover" />
                <div className="flex-1"><div className="text-[12px] font-semibold">{m.name}</div><div className="text-[11px] text-[#777]">{rupee(m.price)}</div></div>
                <span className="px-3 h-7 rounded-lg text-[11px] font-bold grid place-items-center border" style={{ color, borderColor: color }}>ADD</span>
              </div>
            ))}
          </div>
          <div className="mt-auto mx-3 mb-3 h-12 rounded-2xl text-white flex items-center justify-between px-4 text-[12px] font-semibold" style={{ background: color }}><span>2 items · ₹938</span><span>View cart →</span></div>
        </div>
      </div>
    </div>
  )
}

/* ═════════════════════════ Abandoned carts ═════════════════════════ */
export function Carts() {
  const carts = customers.slice(0, 12).map((c, i) => ({ c, value: 380 + ((i * 271) % 1900), items: 1 + (i % 5), ago: `${(i * 17) % 180 + 4}m`, stage: ['Cart', 'Checkout', 'Payment failed', 'Cart'][i % 4], recovered: i % 5 === 0 }))
  return (
    <div>
      <PageHeader eyebrow="Online" title="Abandoned Carts" sub="Recover lost app & website orders with timed WhatsApp nudges and one-tap coupons."
        actions={<button className="btn btn-primary"><Settings2 size={15} />Recovery flow</button>} />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-5"><Stat label="Abandoned today" value="38" hint={rupee(41820)} tone="chili" /><Stat label="Recovered" value="11" delta={14} hint={rupee(12480)} /><Stat label="Recovery rate" value="28.9%" tone="plum" /><Stat label="Top drop-off" value="Payment" hint="UPI timeouts" tone="saffron" /></div>
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_340px] gap-5">
        <Card pad={false}>
          <table className="tbl w-full">
            <thead><tr><th>Customer</th><th>Stage</th><th>Items</th><th>Value</th><th>Abandoned</th><th>Status</th><th /></tr></thead>
            <tbody>{carts.map((r, i) => (
              <tr key={i}><td><div className="flex items-center gap-2.5"><Avatar name={r.c.name} size={28} /><div><div className="font-medium">{r.c.name}</div><div className="text-[11.5px] text-faint">{r.c.phone}</div></div></div></td>
                <td><Badge tone={r.stage === 'Payment failed' ? 'red' : r.stage === 'Checkout' ? 'amber' : 'gray'}>{r.stage}</Badge></td><td>{r.items}</td><td className="font-semibold num">{rupee(r.value)}</td><td className="text-sub">{r.ago} ago</td>
                <td>{r.recovered ? <Badge tone="green" dot>Recovered</Badge> : <Badge dot>Open</Badge>}</td>
                <td><div className="flex gap-1 justify-end"><button className="btn btn-outline btn-sm" onClick={() => toast(`Reminder sent to ${r.c.name.split(' ')[0]}`)}><Send size={13} />Nudge</button><button className="btn btn-ghost btn-sm" onClick={() => toast('Coupon COMEBACK sent')}><TicketPercent size={13} /></button></div></td></tr>
            ))}</tbody>
          </table>
        </Card>
        <Card title="Automatic recovery flow">
          {[['15 min', 'WhatsApp: “Your Kosha Mangsho is waiting”', 'Sent 38 · 31% open'], ['2 hours', 'Push + 10% off up to ₹75', 'Sent 24 · 9 recovered'], ['Next day 12pm', 'Lunch reminder with cart link', 'Sent 12 · 2 recovered']].map(([t, m, s], i) => (
            <div key={t} className="flex gap-3 pb-4 relative"><div className="flex flex-col items-center"><span className="w-7 h-7 rounded-full bg-brand-50 dark:bg-brand-900/40 text-brand-700 dark:text-brand-200 grid place-items-center text-[12px] font-bold">{i + 1}</span>{i < 2 && <span className="flex-1 w-px bg-line mt-1" />}</div><div className="pb-2"><div className="text-[12px] text-faint">After {t}</div><div className="text-[13px] font-medium">{m}</div><div className="text-[11.5px] text-sub">{s}</div></div></div>
          ))}
        </Card>
      </div>
    </div>
  )
}
