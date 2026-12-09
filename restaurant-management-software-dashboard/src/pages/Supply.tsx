import { useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Plus, Download, ClipboardCheck, ArrowRightLeft, Sparkles, Truck, Star, Phone, PackageCheck, Factory, Send, AlertTriangle, ScanBarcode, Trash2, Camera, FileText, Snowflake } from 'lucide-react'
import { PageHeader, Card, Badge, Status, Segmented, SearchBox, Stat, Progress, Drawer, Field, toast, Avatar } from '@/components/ui'
import { Tip, axisProps, gridProps, C } from '@/components/charts'
import { ingredients, suppliers, purchaseOrders, wastage, outlets, type Ingredient } from '@/data/mock'
import { cn, rupee, compact } from '@/lib/utils'

const stockState = (i: Ingredient) => (i.stock <= i.reorder ? 'Critical' : i.stock <= i.par * 0.6 ? 'Reorder' : 'Healthy')

/* ═════════════════════════ Inventory ═════════════════════════ */
export function Inventory() {
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('All')
  const [tab, setTab] = useState('Stock')
  const cats = ['All', ...Array.from(new Set(ingredients.map((i) => i.cat)))]
  const rows = ingredients.filter((i) => (cat === 'All' || i.cat === cat) && i.name.toLowerCase().includes(q.toLowerCase()))
  const value = ingredients.reduce((a, i) => a + i.stock * i.cost, 0)
  const crit = ingredients.filter((i) => stockState(i) === 'Critical')
  return (
    <div>
      <PageHeader eyebrow="Supply" title="Inventory" sub="Raw materials, prep and packaging with auto-deduction from every sale via recipes. Low-stock items can auto-86 dishes on every channel."
        actions={<><button className="btn btn-outline"><ScanBarcode size={15} />Scan GRN</button><button className="btn btn-outline"><ClipboardCheck size={15} />Start stock count</button><button className="btn btn-primary"><Plus size={15} />Add material</button></>}>
        <Segmented value={tab} onChange={setTab} options={['Stock', 'Movements', 'Stock audit', 'Transfers']} />
      </PageHeader>
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-5">
        <Stat label="Stock value" value={compact(value)} hint={`${ingredients.length} SKUs`} /><Stat label="Critical" value={crit.length} tone="chili" hint="below reorder" /><Stat label="Expiring ≤ 2 days" value={ingredients.filter((i) => i.expiryDays <= 2).length} tone="saffron" /><Stat label="Variance (last audit)" value="1.8%" delta={-0.6} hint="₹6.2K" tone="plum" /><Stat label="Days of cover" value="3.4" hint="avg across SKUs" tone="sky" />
      </div>

      {tab === 'Stock' && <>
        {crit.length > 0 && (
          <div className="card mb-5 p-4 flex flex-wrap items-center gap-4 border-chili-200 dark:border-chili-900 bg-chili-50/60 dark:bg-chili-900/20">
            <AlertTriangle className="text-chili-600" size={20} />
            <div className="flex-1 min-w-[240px]"><div className="font-semibold text-[13.5px]">{crit.length} materials below reorder level</div><div className="text-[12.5px] text-sub">{crit.map((c) => c.name).join(', ')}</div></div>
            <button className="btn btn-hot" onClick={() => toast(`${crit.length} draft POs created`)}><Sparkles size={15} />Auto-draft POs</button>
          </div>
        )}
        <Card pad={false}>
          <div className="flex flex-wrap items-center gap-3 p-4 border-b border-line">
            <SearchBox value={q} onChange={setQ} placeholder="Search material…" className="w-64" />
            <select className="input w-auto" value={cat} onChange={(e) => setCat(e.target.value)}>{cats.map((c) => <option key={c}>{c}</option>)}</select>
            <div className="flex-1" /><button className="btn btn-ghost btn-sm"><Download size={14} />Export</button>
          </div>
          <div className="overflow-x-auto">
            <table className="tbl w-full">
              <thead><tr><th>Material</th><th>Category</th><th>Location</th><th>Stock vs par</th><th className="!text-right">Daily use</th><th className="!text-right">Cover</th><th className="!text-right">Unit cost</th><th className="!text-right">Value</th><th>Expiry</th><th>Status</th></tr></thead>
              <tbody>{rows.map((i) => {
                const st = stockState(i)
                return (
                  <tr key={i.id}>
                    <td><div className="font-medium">{i.name}</div><div className="text-[11.5px] text-faint">{i.supplier}</div></td>
                    <td className="text-sub">{i.cat}</td><td><span className="flex items-center gap-1 text-[12px] text-sub">{i.location.includes('freezer') || i.location.includes('chiller') ? <Snowflake size={12} /> : null}{i.location}</span></td>
                    <td><div className="w-40"><div className="flex justify-between text-[11.5px] mb-1"><span className="num font-semibold">{i.stock} {i.unit}</span><span className="text-faint num">par {i.par}</span></div><Progress value={(i.stock / i.par) * 100} tone={st === 'Critical' ? 'chili' : st === 'Reorder' ? 'saffron' : 'brand'} /></div></td>
                    <td className="text-right num text-sub">{i.usage} {i.unit}</td>
                    <td className={cn('text-right num', i.stock / i.usage < 1.5 && 'text-chili-600 font-semibold')}>{(i.stock / i.usage).toFixed(1)}d</td>
                    <td className="text-right num">{rupee(i.cost)}</td><td className="text-right num font-semibold">{rupee(i.stock * i.cost)}</td>
                    <td><Badge tone={i.expiryDays <= 1 ? 'red' : i.expiryDays <= 3 ? 'amber' : 'gray'}>{i.expiryDays}d</Badge></td>
                    <td><Status s={st === 'Critical' ? 'critical' : st === 'Reorder' ? 'reorder' : 'healthy'} /></td>
                  </tr>
                )
              })}</tbody>
            </table>
          </div>
        </Card>
      </>}

      {tab === 'Movements' && (
        <Card pad={false} title="Stock ledger" sub="Every in/out with source document">
          <table className="tbl w-full"><thead><tr><th>Time</th><th>Material</th><th>Type</th><th>Reference</th><th className="!text-right">Qty</th><th>By</th></tr></thead>
            <tbody>{[['21:42', 'Chicken (boneless)', 'Sale deduction', 'Bill #8812 · Butter Chicken ×2', '−0.44 kg', 'System'], ['21:05', 'Makhani gravy base', 'Production', 'Batch CK-1182', '+12 L', 'Central Kitchen'], ['20:40', 'Makhani gravy base', 'Wastage', 'Over-production', '−2.5 L', 'Chef Sourav'], ['18:12', 'Prawns (tiger)', 'GRN', 'PO-24118', '+5 kg', 'Store - Kalu'], ['17:30', 'Paneer', 'Transfer out', 'TR-332 → Salt Lake', '−4 kg', 'Ananya'], ['16:02', 'Kingfisher Ultra 650', 'GRN', 'PO-24114', '+48 btl', 'Bar - Joseph'], ['11:00', 'Mishti Doi', 'Wastage', 'Expired', '−6 cups', 'Rina']].map((r, i) => (
              <tr key={i}><td className="font-mono text-sub">{r[0]}</td><td className="font-medium">{r[1]}</td><td><Badge tone={r[2].includes('GRN') || r[2] === 'Production' ? 'green' : r[2] === 'Wastage' ? 'red' : r[2].includes('Transfer') ? 'violet' : 'gray'}>{r[2]}</Badge></td><td className="text-sub">{r[3]}</td><td className={cn('text-right num font-semibold', r[4].startsWith('+') ? 'text-brand-600' : 'text-chili-600')}>{r[4]}</td><td className="text-sub">{r[5]}</td></tr>
            ))}</tbody>
          </table>
        </Card>
      )}

      {tab === 'Stock audit' && (
        <Card pad={false} title="Physical count · Sunday close" sub="Blind count on handheld · variance auto-posted after manager approval" action={<button className="btn btn-primary btn-sm">Approve & post</button>}>
          <table className="tbl w-full"><thead><tr><th>Material</th><th className="!text-right">System</th><th className="!text-right">Counted</th><th className="!text-right">Variance</th><th className="!text-right">Value</th><th>Reason</th></tr></thead>
            <tbody>{ingredients.slice(0, 10).map((i, k) => { const v = [0, -0.4, 0.2, -1.1, 0, -0.3, 0, 0.5, -2, 0][k]; return <tr key={i.id}><td className="font-medium">{i.name}</td><td className="text-right num">{i.stock}</td><td className="text-right"><input className="input h-8 w-24 text-right ml-auto" defaultValue={(i.stock + v).toFixed(1)} /></td><td className={cn('text-right num font-semibold', v < 0 ? 'text-chili-600' : v > 0 ? 'text-brand-600' : 'text-faint')}>{v > 0 ? '+' : ''}{v} {i.unit}</td><td className="text-right num">{rupee(Math.abs(v) * i.cost)}</td><td>{v ? <select className="input h-8 w-36"><option>Unrecorded waste</option><option>Portion variance</option><option>Theft suspected</option><option>Counting error</option></select> : <span className="text-faint">—</span>}</td></tr> })}</tbody>
          </table>
        </Card>
      )}

      {tab === 'Transfers' && (
        <Card pad={false} title="Inter-outlet transfers" action={<button className="btn btn-primary btn-sm"><ArrowRightLeft size={13} />New transfer</button>}>
          <table className="tbl w-full"><thead><tr><th>Transfer</th><th>From → To</th><th>Items</th><th className="!text-right">Value</th><th>Status</th></tr></thead>
            <tbody>{[['TR-332', 'Park Street → Salt Lake', 3, 4820, 'Received'], ['TR-331', 'Central Kitchen → New Town', 9, 18640, 'Pending'], ['TR-330', 'Central Kitchen → Gariahat', 6, 9210, 'Received'], ['TR-329', 'Salt Lake → Park Street', 2, 1320, 'Cancelled']].map((r) => <tr key={r[0] as string}><td className="font-mono font-semibold">{r[0]}</td><td>{r[1]}</td><td>{r[2]}</td><td className="text-right num">{rupee(r[3] as number)}</td><td><Status s={r[4] as string} /></td></tr>)}</tbody>
          </table>
        </Card>
      )}
    </div>
  )
}

/* ═════════════════════════ Purchase & Vendors ═════════════════════════ */
export function Purchase() {
  const [tab, setTab] = useState('Purchase orders')
  const [open, setOpen] = useState(false)
  return (
    <div>
      <PageHeader eyebrow="Supply" title="Purchase & Vendors" sub="Raise, approve and receive POs, match GRNs with invoices, track vendor performance and payables. E-way bills for inter-state purchases."
        actions={<button className="btn btn-primary" onClick={() => setOpen(true)}><Plus size={15} />New purchase order</button>}>
        <Segmented value={tab} onChange={setTab} options={['Purchase orders', 'Vendors', 'Price trends', 'Payables']} />
      </PageHeader>
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-5"><Stat label="Purchases MTD" value="₹13.7L" delta={4.2} /><Stat label="Open POs" value="4" tone="saffron" hint="₹2.2L" /><Stat label="Payables due" value={compact(suppliers.reduce((a, s) => a + s.outstanding, 0))} tone="chili" hint="7 vendors" /><Stat label="Avg on-time" value="92.3%" tone="plum" /><Stat label="Price inflation (30d)" value="+3.8%" hint="seafood +11%" tone="sky" /></div>

      {tab === 'Purchase orders' && (
        <Card pad={false}>
          <table className="tbl w-full"><thead><tr><th>PO</th><th>Vendor</th><th>Deliver to</th><th>Items</th><th>Raised</th><th>Due</th><th>Status</th><th className="!text-right">Amount</th><th /></tr></thead>
            <tbody>{purchaseOrders.map((p) => (
              <tr key={p.id}><td className="font-mono font-semibold">{p.id}</td><td className="font-medium">{p.supplier}</td><td className="text-sub">{p.outlet}</td><td>{p.items}</td><td className="text-sub">{p.date}</td><td className={cn(p.due === 'Today' && 'font-semibold')}>{p.due}</td><td><Status s={p.status} /></td><td className="text-right num font-semibold">{rupee(p.amount)}</td>
                <td>{p.status === 'Awaiting GRN' ? <button className="btn btn-primary btn-sm" onClick={() => toast(`GRN posted for ${p.id}`)}><PackageCheck size={13} />Receive</button> : p.status === 'Pending approval' ? <button className="btn btn-outline btn-sm" onClick={() => toast(`${p.id} approved`)}>Approve</button> : null}</td></tr>
            ))}</tbody>
          </table>
        </Card>
      )}

      {tab === 'Vendors' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">{suppliers.map((s) => (
          <div key={s.id} className="card p-4">
            <div className="flex items-center gap-3"><Avatar name={s.name} size={40} /><div className="flex-1"><div className="font-semibold">{s.name}</div><div className="text-[12px] text-faint">{s.cat} · lead {s.leadDays}d</div></div><Badge tone="amber"><Star size={11} className="fill-current" />{s.rating}</Badge></div>
            <div className="grid grid-cols-3 gap-2 mt-4 text-center">
              <div className="rounded-lg bg-sunken py-2"><div className="text-[11px] text-faint">On-time</div><div className="font-semibold num">{s.onTime}%</div></div>
              <div className="rounded-lg bg-sunken py-2"><div className="text-[11px] text-faint">Due</div><div className="font-semibold num">{compact(s.outstanding)}</div></div>
              <div className="rounded-lg bg-sunken py-2"><div className="text-[11px] text-faint">Last PO</div><div className="font-semibold">{s.lastPO}</div></div>
            </div>
            <div className="flex gap-2 mt-3"><button className="btn btn-outline btn-sm flex-1"><Phone size={13} />Call</button><button className="btn btn-outline btn-sm flex-1"><Send size={13} />WhatsApp PO</button></div>
          </div>
        ))}</div>
      )}

      {tab === 'Price trends' && (
        <Card title="Purchase price index" sub="Weighted by spend · last 12 weeks">
          <div className="h-[320px] -ml-2"><ResponsiveContainer><BarChart data={['Poultry', 'Mutton', 'Seafood', 'Dairy', 'Vegetables', 'Dry goods', 'Oils', 'Bar'].map((c, i) => ({ c, v: [2.1, 4.8, 11.2, 1.4, -6.3, 0.8, 3.1, 0].at(i)! }))}><CartesianGrid {...gridProps} /><XAxis dataKey="c" {...axisProps} /><YAxis {...axisProps} tickFormatter={(v) => `${v}%`} /><Tooltip content={<Tip fmt={(v) => `${v}%`} />} cursor={{ fill: 'rgb(var(--sunken))' }} /><Bar dataKey="v" name="Price change" radius={[6, 6, 0, 0]}>{[2.1, 4.8, 11.2, 1.4, -6.3, 0.8, 3.1, 0].map((v, i) => <Cell key={i} fill={v > 5 ? C.red : v < 0 ? C.green2 : C.amber} />)}</Bar></BarChart></ResponsiveContainer></div>
        </Card>
      )}

      {tab === 'Payables' && (
        <Card pad={false}><table className="tbl w-full"><thead><tr><th>Vendor</th><th>Invoices</th><th>Oldest</th><th className="!text-right">Outstanding</th><th /></tr></thead>
          <tbody>{suppliers.filter((s) => s.outstanding).map((s, i) => <tr key={s.id}><td className="font-medium">{s.name}</td><td>{(i % 4) + 1}</td><td><Badge tone={i % 3 === 0 ? 'red' : 'gray'}>{[34, 12, 8, 21, 5, 3, 46][i]} days</Badge></td><td className="text-right num font-semibold">{rupee(s.outstanding)}</td><td><button className="btn btn-outline btn-sm">Record payment</button></td></tr>)}</tbody></table></Card>
      )}

      <Drawer open={open} onClose={() => setOpen(false)} title="New purchase order" sub="Suggested quantities = par − stock + 1 day buffer" width={560}
        footer={<><button className="btn btn-ghost" onClick={() => setOpen(false)}>Save draft</button><button className="btn btn-primary" onClick={() => { setOpen(false); toast('PO-24119 sent to vendor on WhatsApp') }}><Send size={14} />Send to vendor</button></>}>
        <div className="grid grid-cols-2 gap-3 mb-4"><Field label="Vendor"><select className="input">{suppliers.map((s) => <option key={s.id}>{s.name}</option>)}</select></Field><Field label="Deliver to"><select className="input">{outlets.map((o) => <option key={o.id}>{o.name}</option>)}</select></Field></div>
        <div className="border border-line rounded-xl divide-y divide-line">{ingredients.filter((i) => i.supplier === 'Bay Seafoods' || stockState(i) !== 'Healthy').slice(0, 6).map((i) => (
          <div key={i.id} className="flex items-center gap-3 px-3 py-2.5 text-[13px]"><span className="flex-1">{i.name}<span className="block text-[11px] text-faint">stock {i.stock} · par {i.par} {i.unit}</span></span><input className="input h-8 w-20 text-right" defaultValue={Math.max(0, +(i.par - i.stock + i.usage).toFixed(1))} /><span className="w-20 text-right num">{rupee(Math.max(0, i.par - i.stock + i.usage) * i.cost)}</span></div>
        ))}</div>
      </Drawer>
    </div>
  )
}

/* ═════════════════════════ Central Kitchen ═════════════════════════ */
export function CentralKitchen() {
  const batches = [
    { id: 'CK-1184', item: 'Makhani gravy base', qty: '40 L', for: 'All outlets', status: 'Cooking', pct: 60, chef: 'Arjun' },
    { id: 'CK-1185', item: 'Biryani masala blend', qty: '6 kg', for: 'All outlets', status: 'Queued', pct: 0, chef: 'Sourav' },
    { id: 'CK-1183', item: 'Kosha mangsho (par-cooked)', qty: '18 kg', for: 'Park St, Salt Lake', status: 'Packing', pct: 85, chef: 'Arjun' },
    { id: 'CK-1182', item: 'Ginger-garlic paste', qty: '12 kg', for: 'All outlets', status: 'Dispatched', pct: 100, chef: 'Kalu' },
    { id: 'CK-1181', item: 'Mishti doi (set)', qty: '240 cups', for: 'All outlets', status: 'Dispatched', pct: 100, chef: 'Rina' },
  ]
  return (
    <div>
      <PageHeader eyebrow="Supply" title="Central Kitchen" sub="Indents from outlets → production plan → batch cooking with yields → dispatch challans → receipt at outlet. Returns of damaged stock flow back here."
        actions={<><button className="btn btn-outline"><FileText size={15} />Dispatch challan</button><button className="btn btn-primary"><Factory size={15} />Plan production</button></>} />
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-5"><Stat label="Indents today" value="12" hint="4 outlets" /><Stat label="Batches" value="5" tone="plum" /><Stat label="Yield accuracy" value="96.2%" delta={1.1} /><Stat label="Dispatch on-time" value="100%" tone="sky" /><Stat label="Transfer value" value="₹84.6K" tone="saffron" /></div>
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_360px] gap-5">
        <Card title="Production board" pad={false}>
          <table className="tbl w-full"><thead><tr><th>Batch</th><th>Item</th><th>Qty</th><th>For</th><th>Chef</th><th>Progress</th><th>Status</th></tr></thead>
            <tbody>{batches.map((b) => <tr key={b.id}><td className="font-mono font-semibold">{b.id}</td><td className="font-medium">{b.item}</td><td>{b.qty}</td><td className="text-sub">{b.for}</td><td>{b.chef}</td><td><div className="w-32"><Progress value={b.pct} tone={b.pct === 100 ? 'brand' : 'saffron'} /></div></td><td><Badge tone={b.status === 'Dispatched' ? 'green' : b.status === 'Queued' ? 'gray' : 'amber'} dot>{b.status}</Badge></td></tr>)}</tbody>
          </table>
        </Card>
        <Card title="Outlet indents" sub="Requested for tomorrow 7am">
          {outlets.filter((o) => o.id !== 'ck').map((o, i) => (
            <div key={o.id} className="flex items-center gap-3 py-3 border-t border-line first:border-0"><div className="flex-1"><div className="text-[13px] font-medium">{o.name}</div><div className="text-[11.5px] text-faint">{[14, 9, 18, 6][i]} items · {rupee([24800, 16400, 31200, 8900][i])}</div></div><Badge tone={i === 2 ? 'amber' : 'green'}>{i === 2 ? 'Partial' : 'Approved'}</Badge></div>
          ))}
        </Card>
      </div>
    </div>
  )
}

/* ═════════════════════════ Wastage Lab ═════════════════════════ */
export function Wastage() {
  const byReason = useMemo(() => {
    const m: Record<string, number> = {}
    wastage.forEach((w) => (m[w.reason] = (m[w.reason] ?? 0) + w.value))
    return Object.entries(m).map(([name, value]) => ({ name, value }))
  }, [])
  const total = wastage.reduce((a, w) => a + w.value, 0)
  const cols = [C.red, C.amber, C.plum, C.green2, C.sky, C.green, C.red2]
  return (
    <div>
      <PageHeader eyebrow="Supply" title="Wastage Lab" sub="Log waste in two taps from any station (with photo), see what it costs, and fix the root cause — over-prep, spoilage, returns or cancellations."
        actions={<button className="btn btn-hot"><Trash2 size={15} />Log wastage</button>} />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-5"><Stat label="Waste today" value={rupee(total)} tone="chili" hint="0.9% of sales" /><Stat label="Waste MTD" value="₹38.4K" delta={-12.6} hint="vs last month" /><Stat label="Top reason" value="Over-prep" tone="saffron" /><Stat label="Prep forecast accuracy" value="91%" tone="plum" hint="AI prep sheets" /></div>
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <Card title="By reason">
          <div className="flex items-center gap-4"><PieChart width={160} height={160}><Pie data={byReason} dataKey="value" innerRadius={48} outerRadius={74} paddingAngle={2} stroke="none">{byReason.map((_, i) => <Cell key={i} fill={cols[i]} />)}</Pie></PieChart>
            <div className="space-y-1.5 flex-1">{byReason.map((r, i) => <div key={r.name} className="flex items-center gap-2 text-[12.5px]"><span className="w-2.5 h-2.5 rounded-[3px]" style={{ background: cols[i] }} /><span className="flex-1 text-sub">{r.name}</span><span className="num font-semibold">{rupee(r.value)}</span></div>)}</div></div>
        </Card>
        <Card title="Today’s log" className="xl:col-span-2" pad={false}>
          <table className="tbl w-full"><thead><tr><th>Time</th><th>Item</th><th>Qty</th><th>Reason</th><th>Station</th><th>By</th><th className="!text-right">Cost</th><th /></tr></thead>
            <tbody>{wastage.map((w) => <tr key={w.id}><td className="font-mono text-sub">{w.time}</td><td className="font-medium">{w.item}</td><td>{w.qty}</td><td><Badge tone={w.reason === 'Spoilage' || w.reason === 'Expired' ? 'red' : w.reason === 'Over-production' ? 'amber' : 'gray'}>{w.reason}</Badge></td><td className="text-sub">{w.station}</td><td className="text-sub">{w.by}</td><td className="text-right num font-semibold">{rupee(w.value)}</td><td><Camera size={14} className="text-faint" /></td></tr>)}</tbody>
          </table>
        </Card>
      </div>
      <div className="card mt-5 p-5 flex gap-4 items-start bg-gradient-to-br from-brand-50 to-surface dark:from-brand-900/30 dark:to-surface">
        <Sparkles className="text-brand-600 shrink-0" />
        <div><div className="font-semibold">Insight: Makhani gravy is over-prepped on weekdays</div><p className="text-[13px] text-sub mt-1">Average leftover 2.1 L Mon–Thu (₹390/day). Reduce the weekday batch from 20 L to 17 L — saves ≈ ₹9,400/month with &lt;1% stock-out risk based on the last 8 weeks of sales.</p><button className="btn btn-primary btn-sm mt-3" onClick={() => toast('Prep par updated to 17 L (Mon–Thu)')}>Apply to prep sheet</button></div>
      </div>
    </div>
  )
}
