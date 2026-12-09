import { useState } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Plus, Printer, Monitor, Tablet, Smartphone, Wifi, WifiOff, RefreshCw, Store, Star, ArrowUpRight, Search, ShieldAlert, Download, Building2, Receipt, Percent, Languages, Bell, Database, KeyRound, Palette, Tv, BellRing, ScanLine, Scale } from 'lucide-react'
import { PageHeader, Card, Badge, Status, Segmented, Stat, Toggle, SearchBox, Field, toast, Avatar } from '@/components/ui'
import { Tip, axisProps, gridProps, C } from '@/components/charts'
import { outlets, activity } from '@/data/mock'
import { cn, rupee, compact } from '@/lib/utils'
import { PlatformMark } from './Online'
import { ACCENTS, FONT_PRESETS, load as loadAppearance, save as saveAppearance, type Appearance, type FontKey } from '@/lib/appearance'

/* ═════════════════════════ Outlets & HQ ═════════════════════════ */
export function Outlets() {
  const live = outlets.filter((o) => o.sales)
  return (
    <div>
      <PageHeader eyebrow="Organisation" title="Outlets & HQ" sub="Chain view across every outlet and the central kitchen — compare, push menus and prices centrally, and drill into any branch." actions={<button className="btn btn-primary"><Plus size={15} />Add outlet</button>} />
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-5"><Stat label="Chain sales today" value={compact(live.reduce((a, o) => a + o.sales, 0))} delta={10.6} /><Stat label="Orders" value={live.reduce((a, o) => a + o.orders, 0)} tone="plum" /><Stat label="Outlets live" value={`${outlets.length - 1}/${outlets.length - 1}`} tone="sky" /><Stat label="Avg food cost" value="31.1%" tone="saffron" /><Stat label="Avg rating" value="4.45★" tone="chili" /></div>
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_420px] gap-5 mb-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">{outlets.map((o) => (
          <div key={o.id} className="card p-5">
            <div className="flex items-start gap-3"><span className="w-11 h-11 rounded-xl bg-brand-700 text-white grid place-items-center"><Store size={19} /></span><div className="flex-1"><div className="font-semibold text-[15px]">{o.name}</div><div className="text-[12px] text-faint">{o.type} · {o.area}</div></div><Badge tone={o.status === 'open' ? 'green' : 'amber'} dot>{o.status}</Badge></div>
            <div className="grid grid-cols-4 gap-2 mt-4 text-center">{[['Sales', o.sales ? compact(o.sales) : '—'], ['Orders', o.orders], ['Food cost', o.foodCost ? `${o.foodCost}%` : '—'], ['Rating', o.rating ? `${o.rating}★` : '—']].map(([l, v]) => <div key={l as string} className="rounded-lg bg-sunken py-2"><div className="text-[10.5px] text-faint">{l}</div><div className="font-semibold text-[13px] num">{v}</div></div>)}</div>
            <div className="flex items-center gap-2 mt-4 text-[12px] text-sub"><Avatar name={o.manager} size={22} />{o.manager}<button className="ml-auto text-brand-700 dark:text-brand-300 font-medium flex items-center gap-0.5">Open <ArrowUpRight size={13} /></button></div>
          </div>
        ))}</div>
        <Card title="Sales by outlet" sub="Today">
          <div className="h-[300px] -ml-2"><ResponsiveContainer><BarChart data={live} layout="vertical"><CartesianGrid {...gridProps} horizontal={false} vertical /><XAxis type="number" {...axisProps} tickFormatter={(v) => compact(v)} /><YAxis type="category" dataKey="name" {...axisProps} width={100} /><Tooltip content={<Tip />} cursor={{ fill: 'rgb(var(--sunken))' }} /><Bar dataKey="sales" name="Sales" fill={C.green} radius={[0, 6, 6, 0]} /></BarChart></ResponsiveContainer></div>
        </Card>
      </div>
      <Card title="Central controls" sub="Push from HQ to selected outlets">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">{[['Master menu & prices', 'Last pushed 2h ago · 4 outlets'], ['Taxes & charges', 'Synced'], ['Offers & coupons', '3 chain-wide offers'], ['Recipes & BOM', 'Central recipe book v14']].map(([t, d]) => <div key={t} className="rounded-xl border border-line p-4"><div className="text-[13px] font-semibold">{t}</div><div className="text-[12px] text-faint mb-3">{d}</div><button className="btn btn-outline btn-sm w-full" onClick={() => toast(`${t} pushed to all outlets`)}><RefreshCw size={13} />Push now</button></div>)}</div>
      </Card>
    </div>
  )
}

/* ═════════════════════════ Devices ═════════════════════════ */
const devices = [
  { n: 'Counter POS 1', t: 'Billing terminal', icon: Monitor, s: 'Online', d: 'Windows · v4.2.1' }, { n: 'Counter POS 2', t: 'Billing terminal', icon: Monitor, s: 'Online', d: 'Windows · v4.2.1' },
  { n: 'Captain app ×6', t: 'Handheld ordering', icon: Smartphone, s: 'Online', d: 'Android · 6 active' }, { n: 'KDS — Tandoor', t: 'Kitchen display', icon: Tablet, s: 'Online', d: '21" touch' },
  { n: 'KDS — Curry', t: 'Kitchen display', icon: Tablet, s: 'Online', d: '21" touch' }, { n: 'KDS — Wok', t: 'Kitchen display', icon: Tablet, s: 'Offline', d: 'Last seen 4m ago' },
  { n: 'Expo / Pass screen', t: 'KOT pass', icon: Tv, s: 'Online', d: '32" TV' }, { n: 'Token display', t: 'Customer screen', icon: Tv, s: 'Online', d: 'Takeaway counter' },
  { n: 'Self-order kiosk', t: 'Kiosk', icon: ScanLine, s: 'Online', d: 'Lobby' }, { n: 'Table buzzers', t: 'Wireless calling', icon: BellRing, s: 'Online', d: '24 tables' },
  { n: 'Weighing scale', t: 'Store', icon: Scale, s: 'Online', d: 'Bluetooth' },
]
const printers = [['Counter (bill)', '80mm thermal · USB', 'Online', 'Bills'], ['Tandoor KOT', '80mm · LAN 192.168.1.41', 'Online', 'Tandoor, Grill'], ['Curry KOT', '80mm · LAN 192.168.1.42', 'Paper low', 'Curry'], ['Wok KOT', '80mm · LAN 192.168.1.43', 'Online', 'Wok'], ['Bar KOT', '58mm · Bluetooth', 'Online', 'Bar, Cold'], ['Label printer', 'Packaging labels', 'Online', 'Delivery']]
export function Devices() {
  return (
    <div>
      <PageHeader eyebrow="Organisation" title="Devices & Printers" sub="Billing terminals, captain apps, KDS screens, station-wise KOT printers, token displays, kiosks and buzzers — with health monitoring and offline mode." actions={<button className="btn btn-primary"><Plus size={15} />Pair device</button>} />
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mb-5">{devices.map((d) => (
        <div key={d.n} className="card p-4 flex items-center gap-3"><span className={cn('w-10 h-10 rounded-xl grid place-items-center', d.s === 'Online' ? 'bg-brand-50 text-brand-700 dark:bg-brand-900/40 dark:text-brand-200' : 'bg-chili-50 text-chili-600 dark:bg-chili-900/30')}><d.icon size={18} /></span><div className="flex-1 min-w-0"><div className="text-[13px] font-semibold truncate">{d.n}</div><div className="text-[11.5px] text-faint">{d.t} · {d.d}</div></div>{d.s === 'Online' ? <Wifi size={15} className="text-brand-500" /> : <WifiOff size={15} className="text-chili-500" />}</div>
      ))}</div>
      <Card pad={false} title="KOT routing & printers" sub="Each item prints at its station; bills at the counter">
        <table className="tbl w-full"><thead><tr><th>Printer</th><th>Connection</th><th>Prints</th><th>Status</th><th /></tr></thead>
          <tbody>{printers.map((p) => <tr key={p[0]}><td className="font-medium flex items-center gap-2"><Printer size={14} className="text-faint" />{p[0]}</td><td className="text-sub">{p[1]}</td><td>{p[3].split(', ').map((x) => <Badge key={x} className="mr-1">{x}</Badge>)}</td><td><Badge tone={p[2] === 'Online' ? 'green' : 'amber'} dot>{p[2]}</Badge></td><td><button className="btn btn-ghost btn-sm" onClick={() => toast(`Test page sent to ${p[0]}`)}>Test print</button></td></tr>)}</tbody></table>
      </Card>
      <div className="card mt-5 p-5 flex items-center gap-4"><Database className="text-brand-600" /><div className="flex-1"><div className="font-semibold">Offline-first</div><div className="text-[12.5px] text-sub">If internet drops, billing, KOT and KDS keep working on the local network and sync automatically when back online. Last sync 12s ago · 0 pending.</div></div><Badge tone="green" dot>Healthy</Badge></div>
    </div>
  )
}

/* ═════════════════════════ Integrations ═════════════════════════ */
const integrations: [string, string, string[]][] = [
  ['Online ordering', 'Aggregators & direct channels', ['Swiggy', 'Zomato', 'ONDC', 'Magicpin', 'Own App', 'Website']],
  ['Payments', 'Gateways, UPI & card machines', ['Razorpay', 'PhonePe', 'Paytm', 'Pine Labs', 'BharatPe']],
  ['Dining & reservations', 'Bookings & discovery', ['Zomato Dining', 'EazyDiner', 'District', 'Google Reserve']],
  ['Delivery (3PL)', 'Fallback fleets', ['Shadowfax', 'Porter', 'Pidge', 'Dunzo']],
  ['Messaging & CRM', 'WhatsApp, SMS, email', ['WhatsApp Cloud API', 'Gupshup', 'MSG91', 'Mailchimp']],
  ['Accounting & HR', 'Books, payroll, attendance', ['Tally Prime', 'Zoho Books', 'ClearTax (GST)', 'Biometric devices']],
]
export function Integrations() {
  const [on, setOn] = useState<Record<string, boolean>>({ Swiggy: true, Zomato: true, ONDC: true, 'Own App': true, Website: true, Razorpay: true, PhonePe: true, 'Pine Labs': true, 'Zomato Dining': true, EazyDiner: true, Shadowfax: true, 'WhatsApp Cloud API': true, MSG91: true, 'Tally Prime': true, 'ClearTax (GST)': true, 'Biometric devices': true })
  return (
    <div>
      <PageHeader eyebrow="Organisation" title="Integrations" sub="Connect aggregators, payments, delivery, messaging and accounting. Open REST API & webhooks for anything else." actions={<button className="btn btn-outline"><KeyRound size={15} />API keys & webhooks</button>} />
      <div className="space-y-6">{integrations.map(([g, d, apps]) => (
        <div key={g}><div className="mb-2.5"><span className="font-semibold">{g}</span> <span className="text-[12.5px] text-faint">· {d}</span></div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">{apps.map((a) => (
            <div key={a} className="card p-3.5 flex items-center gap-3"><PlatformMark p={a} size={34} /><div className="flex-1 min-w-0"><div className="text-[13px] font-semibold truncate">{a}</div><div className={cn('text-[11px]', on[a] ? 'text-brand-600 dark:text-brand-300' : 'text-faint')}>{on[a] ? 'Connected' : 'Not connected'}</div></div><Toggle size="sm" on={!!on[a]} onChange={(v) => setOn({ ...on, [a]: v })} /></div>
          ))}</div></div>
      ))}</div>
    </div>
  )
}

/* ═════════════════════════ Audit log ═════════════════════════ */
export function Audit() {
  const [q, setQ] = useState('')
  const rows = [...activity, ...activity.map((a) => ({ ...a, when: a.when.replace('2', '1') }))].filter((a) => `${a.who} ${a.what}`.toLowerCase().includes(q.toLowerCase()))
  return (
    <div>
      <PageHeader eyebrow="Organisation" title="Audit Log" sub="Immutable trail of every sensitive action — discounts, voids, reprints, price edits, stock adjustments, logins — with risk flags." actions={<><SearchBox value={q} onChange={setQ} placeholder="Search actions…" className="w-64" /><button className="btn btn-outline"><Download size={15} />Export</button></>} />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-5"><Stat label="Actions today" value="1,284" /><Stat label="Flagged" value="7" tone="chili" /><Stat label="Discount overrides" value="4" tone="saffron" /><Stat label="Post-KOT voids" value="3" tone="plum" /></div>
      <Card pad={false}><table className="tbl w-full"><thead><tr><th>Time</th><th>Who</th><th>Action</th><th>Device</th><th>Risk</th></tr></thead>
        <tbody>{rows.map((a, i) => <tr key={i}><td className="font-mono text-sub">{a.when}</td><td><div className="flex items-center gap-2"><Avatar name={a.who} size={26} /><span className="font-medium">{a.who}</span></div></td><td className="text-sub">{a.what}</td><td className="text-sub">{['Counter POS 1', 'Captain app · Rahul', 'Owner app', 'System', 'Captain app · Sneha', 'KDS — Curry'][i % 6]}</td><td>{a.risk ? <Badge tone="red" dot><ShieldAlert size={11} />Flagged</Badge> : <Badge>Normal</Badge>}</td></tr>)}</tbody></table></Card>
    </div>
  )
}

/* ═════════════════════════ Settings ═════════════════════════ */
export function Settings() {
  const [tab, setTab] = useState('Business')
  const [ap, setAp] = useState<Appearance>(loadAppearance)
  const chg = (n: Partial<Appearance>) => { const v = { ...ap, ...n }; setAp(v); saveAppearance(v) }
  return (
    <div>
      <PageHeader eyebrow="Organisation" title="Settings" sub="Business profile, taxes & charges, bill format, order types, notifications, language and data backups." actions={<button className="btn btn-primary" onClick={() => toast('Settings saved')}>Save changes</button>} />
      <div className="grid grid-cols-1 lg:grid-cols-[220px_1fr] gap-5">
        <div className="card p-2 h-fit">{[[Building2, 'Business'], [Percent, 'Taxes & charges'], [Receipt, 'Bill & KOT format'], [Store, 'Order types & areas'], [Bell, 'Notifications'], [Palette, 'Appearance'], [Languages, 'Language & region'], [Database, 'Backup & data']].map(([I, l]) => { const Icon = I as typeof Building2; return <button key={l as string} onClick={() => setTab(l as string)} className={cn('w-full flex items-center gap-2.5 px-3 h-9 rounded-lg text-[13px] text-left', tab === l ? 'bg-brand-50 text-brand-800 dark:bg-brand-900/40 dark:text-brand-100 font-medium' : 'text-sub hover:bg-sunken')}><Icon size={15} />{l as string}</button> })}</div>
        <div>
          {tab === 'Business' && <Card title="Business profile"><div className="grid grid-cols-2 gap-4"><Field label="Legal name"><input className="input" defaultValue="Apna Dhaba Foods Pvt Ltd" /></Field><Field label="Brand name"><input className="input" defaultValue="Apna Dhaba" /></Field><Field label="GSTIN"><input className="input font-mono" defaultValue="19AAKCS4821M1Z3" /></Field><Field label="FSSAI"><input className="input font-mono" defaultValue="12824999000731" /></Field><Field label="Phone"><input className="input" defaultValue="+91 33 4000 1122" /></Field><Field label="Email"><input className="input" defaultValue="hello@apnadhaba.example" /></Field><Field label="Address"><textarea className="input h-20 py-2" defaultValue="22 Park Street, Kolkata 700016" /></Field><Field label="Business day ends at" hint="Bills after midnight count for the previous day"><input className="input" defaultValue="04:00" /></Field></div></Card>}
          {tab === 'Taxes & charges' && <Card title="Taxes & charges">{[['GST on food (restaurant)', '5% (2.5 + 2.5)', true], ['GST on bar / room-linked', '18%', false], ['Service charge (optional, removable)', '5%', true], ['Packaging charge (takeaway/delivery)', '₹10 / item', true], ['Round off bills', 'Nearest ₹1', true], ['Inclusive pricing for online', 'Prices include GST', false]].map(([l, v, on]) => <div key={l as string} className="flex items-center gap-4 py-3 border-t border-line first:border-0"><span className="flex-1 text-[13px]">{l as string}</span><input className="input w-44" defaultValue={v as string} /><Toggle on={on as boolean} /></div>)}</Card>}
          {tab === 'Bill & KOT format' && <div className="grid grid-cols-1 xl:grid-cols-2 gap-5"><Card title="Bill options">{['Print logo', 'Show GSTIN & FSSAI', 'Dynamic UPI QR on bill', 'Show savings line', 'Feedback QR', 'Print in Bengali + English', 'Send e-bill on WhatsApp'].map((o, i) => <div key={o} className="flex items-center justify-between py-2.5 border-t border-line first:border-0 text-[13px]"><span>{o}</span><Toggle on={i !== 5} /></div>)}</Card><Card title="KOT options">{['Large font for item names', 'Print modifiers in red (2-colour)', 'Group by course', 'Print allergy banner', 'Beep on new KOT', 'Reprint shows “DUPLICATE”'].map((o) => <div key={o} className="flex items-center justify-between py-2.5 border-t border-line first:border-0 text-[13px]"><span>{o}</span><Toggle on /></div>)}</Card></div>}
          {tab === 'Order types & areas' && <Card title="Order types">{['Dine-in', 'Takeaway', 'Delivery (own fleet)', 'Aggregator delivery', 'Drive-thru / curbside', 'Room service', 'Catering / bulk'].map((o, i) => <div key={o} className="flex items-center justify-between py-2.5 border-t border-line first:border-0 text-[13px]"><span>{o}</span><Toggle on={i < 4 || i === 6} /></div>)}</Card>}
          {tab === 'Notifications' && <Card title="Alert me when">{['Online order not accepted in 2 min', 'KOT older than 18 min', 'Stock below reorder', 'Discount above 15%', 'Void after KOT', 'Negative review (≤2★)', 'Day not closed by 02:00', 'Device offline > 5 min'].map((o) => <div key={o} className="flex items-center justify-between py-2.5 border-t border-line first:border-0 text-[13px]"><span>{o}</span><div className="flex items-center gap-4 text-[12px] text-faint"><label className="flex items-center gap-1"><input type="checkbox" defaultChecked className="accent-brand-600" />App</label><label className="flex items-center gap-1"><input type="checkbox" defaultChecked className="accent-brand-600" />WhatsApp</label></div></div>)}</Card>}
          {tab === 'Appearance' && <div className="space-y-5">
            <Card title="Font style" sub="Applies to the whole system instantly. Each client can have their own default.">
              <div className="grid sm:grid-cols-3 gap-3">{(Object.keys(FONT_PRESETS) as FontKey[]).map((k) => { const f = FONT_PRESETS[k]; return (
                <button key={k} onClick={() => chg({ font: k })} className={cn('text-left rounded-xl border-[1.5px] p-4 transition', ap.font === k ? 'border-brand-500 bg-brand-50 dark:bg-brand-500/10' : 'border-line hover:border-edge')}>
                  <div className="text-[34px] leading-none mb-2" style={{ fontFamily: f.display, fontWeight: 700 }}>{f.sample}<span className="text-[15px] ml-2 font-normal" style={{ fontFamily: f.sans }}>1,24,560</span></div>
                  <div className="font-bold text-[13.5px]">{f.label}{ap.font === k && <span className="ml-2 text-[11px] text-brand-600">In use</span>}</div><div className="text-[12px] text-sub mt-0.5">{f.note}</div>
                </button>) })}</div>
            </Card>
            <Card title="Brand colour" sub="Buttons, sidebar, highlights and charts follow this colour.">
              <div className="flex flex-wrap gap-3">{ACCENTS.map((a) => <button key={a.hex} onClick={() => chg({ accent: a.hex })} className={cn('flex items-center gap-2.5 h-11 pl-2 pr-4 rounded-xl border-[1.5px] text-[13px] font-semibold', ap.accent === a.hex ? 'border-edge shadow-card' : 'border-line hover:border-edge')}><span className="w-7 h-7 rounded-lg" style={{ background: a.hex }} />{a.name}</button>)}
                <label className="flex items-center gap-2.5 h-11 pl-2 pr-4 rounded-xl border-[1.5px] border-line text-[13px] font-semibold cursor-pointer">Custom<input type="color" value={ap.accent} onChange={(e) => chg({ accent: e.target.value })} className="w-7 h-7 rounded border-0 p-0 bg-transparent" /></label></div>
            </Card>
            <Card title="Preview"><div className="flex flex-wrap items-center gap-3"><button className="btn btn-primary">Primary button</button><button className="btn btn-outline">Outline</button><span className="chip bg-brand-50 text-brand-700">Badge</span><div className="font-display text-[26px] font-extrabold">Sales ₹3,56,400</div><span className="text-sub text-[13px]">Body text looks like this across every screen.</span></div></Card>
          </div>}
          {tab === 'Language & region' && <Card title="Language & region"><div className="grid grid-cols-2 gap-4"><Field label="POS language"><select className="input"><option>English</option><option>বাংলা (Bengali)</option><option>हिन्दी (Hindi)</option></select></Field><Field label="Currency"><select className="input"><option>₹ INR</option></select></Field><Field label="Time zone"><select className="input"><option>Asia/Kolkata (IST)</option></select></Field><Field label="Number format"><select className="input"><option>Indian (1,00,000)</option><option>International (100,000)</option></select></Field></div></Card>}
          {tab === 'Backup & data' && <Card title="Backup & data">{[['Automatic cloud backup', 'Every 15 min · last 23:45'], ['Local encrypted backup', 'Daily 04:00 · 30 days kept'], ['Export all data', 'CSV / Excel'], ['Data retention', '7 years (tax compliance)']].map(([l, d], i) => <div key={l} className="flex items-center gap-4 py-3 border-t border-line first:border-0"><div className="flex-1"><div className="text-[13px] font-medium">{l}</div><div className="text-[12px] text-faint">{d}</div></div>{i < 2 ? <Toggle on /> : <button className="btn btn-outline btn-sm">{i === 2 ? 'Export' : 'Change'}</button>}</div>)}</Card>}
        </div>
      </div>
    </div>
  )
}
