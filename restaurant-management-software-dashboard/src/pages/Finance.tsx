import { useState } from 'react'
import { Bar, BarChart, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis, Area } from 'recharts'
import { Download, Lock, Banknote, Smartphone, CreditCard, Wallet, CheckCircle2, AlertTriangle, Upload, FileSpreadsheet, Plus, Receipt, Scale, FileCheck2, Landmark, Printer } from 'lucide-react'
import { PageHeader, Card, Badge, Status, Segmented, Stat, toast, Drawer, Field } from '@/components/ui'
import { Tip, axisProps, gridProps, C, Legend } from '@/components/charts'
import { pnl, daily, reconciliation, expenses, outlets } from '@/data/mock'
import { cn, rupee, compact, pct } from '@/lib/utils'

/* ═════════════════════════ P&L ═════════════════════════ */
export function FinanceOverview() {
  const [period, setPeriod] = useState('MTD')
  const ebitda = pnl.find((p) => p.line === 'EBITDA')!
  const net = pnl.find((p) => p.line === 'Net sales')!
  const prime = pnl.filter((p) => ['Food & beverage cost', 'Staff cost'].includes(p.line)).reduce((a, p) => a - p.mtd, 0)
  return (
    <div>
      <PageHeader eyebrow="Finance" title="P&L Overview" sub="Live profit & loss built from POS sales, purchases, payroll, aggregator payouts and expenses — the founder view of the business."
        actions={<><Segmented value={period} onChange={setPeriod} options={['Today', 'MTD', 'QTD', 'YTD']} /><button className="btn btn-outline"><Download size={15} />Export to Tally</button></>} />
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-5">
        <Stat label="Net sales" value={compact(net.mtd)} delta={8.3} hint="vs last month" />
        <Stat label="Gross margin" value={pct(((net.mtd - 1371400) / net.mtd) * 100)} delta={1.1} tone="plum" />
        <Stat label="Prime cost" value={pct((prime / net.mtd) * 100)} hint="target < 60%" tone="saffron" />
        <Stat label="EBITDA" value={compact(ebitda.mtd)} delta={20.9} tone="sky" />
        <Stat label="EBITDA margin" value={pct((ebitda.mtd / net.mtd) * 100)} delta={2.8} tone="chili" />
      </div>
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_420px] gap-5 mb-5">
        <Card title="Revenue, cost & margin" sub="Daily · last 30 days" action={<Legend items={[{ label: 'Net sales', color: C.green }, { label: 'Food cost %', color: C.red }, { label: 'Labour %', color: C.amber }]} />}>
          <div className="h-[300px] -ml-2"><ResponsiveContainer><ComposedChart data={daily}><CartesianGrid {...gridProps} /><XAxis dataKey="date" {...axisProps} interval={4} /><YAxis yAxisId="l" {...axisProps} tickFormatter={(v) => compact(v)} width={56} /><YAxis yAxisId="r" orientation="right" {...axisProps} tickFormatter={(v) => `${v}%`} domain={[10, 40]} /><Tooltip content={<Tip fmt={(v) => (v < 100 ? `${v}%` : compact(v))} />} /><Bar yAxisId="l" dataKey="sales" name="Net sales" fill={C.green} radius={[4, 4, 0, 0]} /><Line yAxisId="r" dataKey="foodCost" name="Food cost %" stroke={C.red} strokeWidth={2} dot={false} /><Line yAxisId="r" dataKey="labour" name="Labour %" stroke={C.amber} strokeWidth={2} dot={false} /></ComposedChart></ResponsiveContainer></div>
        </Card>
        <Card title="Where each ₹100 goes" sub="Month to date">
          {[['Food & beverage', 30.3, C.red2], ['Staff', 17.9, C.amber], ['Rent & utilities', 10.7, C.plum], ['Aggregator commission', 8.9, C.red], ['Marketing', 2.7, C.sky], ['Other opex', 2.2, C.axis], ['EBITDA (yours)', 27.3, C.green]].map(([l, v, c]) => (
            <div key={l as string} className="flex items-center gap-3 py-1.5"><span className="w-40 text-[12.5px] text-sub">{l}</span><div className="flex-1 h-5 rounded bg-sunken overflow-hidden"><div className="h-full rounded" style={{ width: `${(v as number) * 3.2}%`, background: c as string }} /></div><span className="w-12 text-right text-[12.5px] font-semibold num">₹{v}</span></div>
          ))}
        </Card>
      </div>
      <Card pad={false} title="Profit & loss statement" sub="Apna Dhaba · all outlets · December 2026">
        <table className="tbl w-full"><thead><tr><th>Line</th><th className="!text-right">This month</th><th className="!text-right">% of sales</th><th className="!text-right">Last month</th><th className="!text-right">Budget</th><th className="!text-right">vs budget</th></tr></thead>
          <tbody>{pnl.map((p) => {
            const v = p.mtd - p.budget
            const good = p.mtd >= 0 ? v >= 0 : v >= 0
            return <tr key={p.line} className={cn(p.bold && 'bg-sunken/60')}><td className={cn(p.bold ? 'font-semibold' : 'pl-8')}>{p.line}</td><td className={cn('text-right num', p.bold && 'font-semibold', p.mtd < 0 && 'text-sub')}>{p.mtd < 0 ? `(${rupee(-p.mtd)})` : rupee(p.mtd)}</td><td className="text-right num text-sub">{pct((Math.abs(p.mtd) / net.mtd) * 100)}</td><td className="text-right num text-sub">{rupee(Math.abs(p.last))}</td><td className="text-right num text-sub">{rupee(Math.abs(p.budget))}</td><td className={cn('text-right num font-medium', good ? 'text-brand-600' : 'text-chili-600')}>{v >= 0 ? '+' : '−'}{rupee(Math.abs(v))}</td></tr>
          })}</tbody></table>
      </Card>
    </div>
  )
}

/* ═════════════════════════ Day Close & Cash ═════════════════════════ */
export function DayClose() {
  const [closed, setClosed] = useState(false)
  const modes = [{ m: 'Cash', icon: Banknote, exp: 48620, act: 48420 }, { m: 'UPI', icon: Smartphone, exp: 182340, act: 182340 }, { m: 'Card', icon: CreditCard, exp: 84210, act: 84210 }, { m: 'Wallet / Points', icon: Wallet, exp: 9860, act: 9860 }]
  return (
    <div>
      <PageHeader eyebrow="Finance" title="Day Close & Cash" sub="Shift handovers, cash drawer counts, petty cash and the end-of-day Z-report — locked once the manager signs off."
        actions={<><button className="btn btn-outline"><Printer size={15} />X-report</button><button className={cn('btn', closed ? 'btn-outline' : 'btn-hot')} onClick={() => { setClosed(true); toast('Day closed · Z-report emailed to owner') }}><Lock size={15} />{closed ? 'Day closed' : 'Close day'}</button></>} />
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_380px] gap-5">
        <div className="space-y-5">
          <Card title="Settlement by payment mode" sub="Expected from POS vs counted / gateway settled">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">{modes.map((x) => {
              const d = x.act - x.exp
              return <div key={x.m} className={cn('rounded-xl border p-4', d ? 'border-chili-300 bg-chili-50/50 dark:bg-chili-900/20' : 'border-line')}><div className="flex items-center gap-2 text-[13px] font-semibold"><x.icon size={16} className="text-brand-600" />{x.m}{d ? <AlertTriangle size={14} className="text-chili-600 ml-auto" /> : <CheckCircle2 size={14} className="text-brand-600 ml-auto" />}</div><div className="grid grid-cols-3 gap-2 mt-3 text-[12px]"><div><div className="text-faint">Expected</div><div className="font-semibold num">{rupee(x.exp)}</div></div><div><div className="text-faint">Actual</div><div className="font-semibold num">{rupee(x.act)}</div></div><div><div className="text-faint">Diff</div><div className={cn('font-semibold num', d ? 'text-chili-600' : 'text-brand-600')}>{d ? `−${rupee(-d)}` : '₹0'}</div></div></div></div>
            })}</div>
          </Card>
          <Card title="Cash drawer count" sub="Counter 1 · Vikram (cashier)">
            <div className="grid grid-cols-4 md:grid-cols-8 gap-2">{[[500, 62], [200, 41], [100, 58], [50, 33], [20, 41], [10, 28], [5, 12], [2, 10]].map(([d, n]) => <div key={d} className="rounded-lg border border-line p-2 text-center"><div className="text-[11px] text-faint">₹{d}</div><input className="w-full text-center bg-transparent font-semibold num outline-none" defaultValue={n} /><div className="text-[10.5px] text-faint num">{rupee(d * n)}</div></div>)}</div>
            <div className="flex justify-between mt-4 text-[13px]"><span className="text-sub">Opening float ₹5,000 · Petty cash out ₹2,860</span><span>Counted <b className="num">{rupee(48420)}</b> · <span className="text-chili-600 font-semibold">short ₹200</span></span></div>
          </Card>
        </div>
        <Card title="Z-report" sub="09 Dec 2026 · Park Street">
          <div className="paper rounded-lg p-4 font-mono text-[12px] space-y-1">
            {[['Gross sales', 331130], ['Discounts', -14610], ['Complimentary', -2140], ['Net sales', 314380], ['CGST', 7860], ['SGST', 7860], ['Service charge', 9420], ['Total collected', 339520], ['Bills', 412], ['Covers', 418], ['Voids (3)', -1260], ['Cancelled (6)', -4210]].map(([l, v]) => <div key={l as string} className={cn('flex justify-between', ['Net sales', 'Total collected'].includes(l as string) && 'font-bold border-t border-dashed border-black/25 pt-1')}><span>{l}</span><span>{typeof v === 'number' && Math.abs(v) > 999 ? (v < 0 ? `-${(-v).toLocaleString('en-IN')}` : v.toLocaleString('en-IN')) : v}</span></div>)}
          </div>
          <div className="mt-4 space-y-2 text-[12.5px]">{[['Shift 1 handover', 'Rohit → Vikram · 16:00', true], ['Pending bills settled', '0 open', true], ['Cash variance explained', 'Short ₹200', false], ['Manager sign-off', closed ? 'Ananya · 23:58' : 'Pending', closed]].map(([a, b, ok]) => <div key={a as string} className="flex items-center gap-2">{ok ? <CheckCircle2 size={15} className="text-brand-600" /> : <AlertTriangle size={15} className="text-saffron-500" />}<span className="flex-1">{a as string}</span><span className="text-faint">{b as string}</span></div>)}</div>
        </Card>
      </div>
    </div>
  )
}

/* ═════════════════════════ Payout reconciliation ═════════════════════════ */
export function Reconciliation() {
  return (
    <div>
      <PageHeader eyebrow="Finance" title="Payout Reconciliation" sub="Upload Swiggy, Zomato, Magicpin and ONDC payout sheets — every order is matched against the POS with commission, GST on commission, ads and penalties broken out."
        actions={<><button className="btn btn-outline"><Upload size={15} />Upload payout sheet</button><button className="btn btn-primary"><FileSpreadsheet size={15} />Export report</button></>} />
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-5"><Stat label="Gross (aggregators)" value={compact(reconciliation.reduce((a, r) => a + r.gross, 0))} /><Stat label="Commission + GST" value={compact(reconciliation.reduce((a, r) => a + r.commission + r.gst, 0))} tone="chili" hint="19.8% effective" /><Stat label="Ads spend" value={compact(20600)} tone="saffron" /><Stat label="Short-paid" value={rupee(3412)} tone="chili" hint="1 platform" /><Stat label="Awaiting payout" value={compact(47458)} tone="sky" /></div>
      <Card pad={false} title="Settlement week 30 Nov – 06 Dec">
        <table className="tbl w-full"><thead><tr><th>Platform</th><th className="!text-right">Orders</th><th className="!text-right">Gross</th><th className="!text-right">Commission</th><th className="!text-right">GST on comm.</th><th className="!text-right">Ads</th><th className="!text-right">Expected</th><th className="!text-right">Received</th><th className="!text-right">Difference</th><th>Status</th></tr></thead>
          <tbody>{reconciliation.map((r) => {
            const d = r.received - r.expected
            return <tr key={r.platform}><td className="font-medium">{r.platform}</td><td className="text-right num">{r.orders}</td><td className="text-right num">{rupee(r.gross)}</td><td className="text-right num text-sub">{rupee(r.commission)}</td><td className="text-right num text-sub">{rupee(r.gst)}</td><td className="text-right num text-sub">{rupee(r.ads)}</td><td className="text-right num">{rupee(r.expected)}</td><td className="text-right num font-semibold">{rupee(r.received)}</td><td className={cn('text-right num font-semibold', r.status === 'Mismatch' ? 'text-chili-600' : 'text-faint')}>{r.status === 'Pending' ? '—' : d ? `−${rupee(-d)}` : '₹0'}</td><td><Status s={r.status} /></td></tr>
          })}</tbody></table>
      </Card>
      <Card className="mt-5" title="Zomato mismatch — 9 orders" sub="Likely causes detected automatically" pad={false}>
        <table className="tbl w-full"><thead><tr><th>Order</th><th>Date</th><th>Issue</th><th className="!text-right">POS</th><th className="!text-right">Paid</th><th className="!text-right">Gap</th><th /></tr></thead>
          <tbody>{[['ZM118302', '02 Dec', 'Customer refund charged to merchant', 429, 0], ['ZM118377', '03 Dec', 'Penalty: late handover', 612, 512], ['ZM118410', '03 Dec', 'Discount share higher than agreed', 1240, 1004], ['ZM118522', '05 Dec', 'Packaging charge not passed through', 860, 820]].map((r) => <tr key={r[0] as string}><td className="font-mono">{r[0]}</td><td>{r[1]}</td><td className="text-sub">{r[2]}</td><td className="text-right num">{rupee(r[3] as number)}</td><td className="text-right num">{rupee(r[4] as number)}</td><td className="text-right num text-chili-600 font-semibold">−{rupee((r[3] as number) - (r[4] as number))}</td><td><button className="btn btn-outline btn-sm" onClick={() => toast('Dispute raised with Zomato')}>Raise dispute</button></td></tr>)}</tbody></table>
      </Card>
    </div>
  )
}

/* ═════════════════════════ GST & Compliance ═════════════════════════ */
export function Tax() {
  return (
    <div>
      <PageHeader eyebrow="Finance" title="GST & Compliance" sub="GSTR-1 & GSTR-3B ready summaries, e-invoicing for B2B bills, HSN/SAC-wise sales, TCS from aggregators (Sec 9(5)), and licence renewals."
        actions={<><button className="btn btn-outline"><Download size={15} />GSTR-1 JSON</button><button className="btn btn-primary"><FileCheck2 size={15} />Prepare GSTR-3B</button></>} />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-5"><Stat label="Output GST (Nov)" value="₹2.31L" /><Stat label="Paid by aggregators (9(5))" value="₹71.4K" tone="plum" hint="not payable by you" /><Stat label="B2B e-invoices" value="38" tone="sky" /><Stat label="Filing due" value="11 Dec" tone="chili" hint="GSTR-1" /></div>
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <Card pad={false} title="Tax summary · November 2026">
          <table className="tbl w-full"><thead><tr><th>Supply type</th><th className="!text-right">Taxable</th><th className="!text-right">CGST</th><th className="!text-right">SGST</th></tr></thead>
            <tbody>{[['Restaurant service @5% (B2C)', 3864200], ['Restaurant service @5% (B2B)', 184600], ['Bar / alcohol (state excise, outside GST)', 612400], ['Outdoor catering @18%', 86000]].map(([l, v], i) => <tr key={l as string}><td>{l}</td><td className="text-right num">{rupee(v as number)}</td><td className="text-right num">{i === 2 ? '—' : rupee((v as number) * (i === 3 ? 0.09 : 0.025))}</td><td className="text-right num">{i === 2 ? '—' : rupee((v as number) * (i === 3 ? 0.09 : 0.025))}</td></tr>)}</tbody></table>
        </Card>
        <Card title="Licences & renewals">
          {[['FSSAI licence', '12 Mar 2027', 'ok'], ['Trade licence (KMC)', '31 Mar 2027', 'ok'], ['Excise / bar licence', '31 Mar 2027', 'ok'], ['Fire NOC', '14 Jan 2027', 'warn'], ['Shop & Establishment', '—', 'ok'], ['Music licence (PPL/IPRS)', '20 Dec 2026', 'hot']].map(([l, d, s]) => <div key={l} className="flex items-center gap-3 py-2.5 border-t border-line first:border-0 text-[13px]"><Landmark size={15} className="text-faint" /><span className="flex-1">{l}</span><span className="text-sub">{d}</span><Badge tone={s === 'ok' ? 'green' : s === 'warn' ? 'amber' : 'red'} dot>{s === 'ok' ? 'Valid' : s === 'warn' ? '36 days' : '11 days'}</Badge></div>)}
        </Card>
      </div>
    </div>
  )
}

/* ═════════════════════════ Expenses ═════════════════════════ */
export function Expenses() {
  const [open, setOpen] = useState(false)
  return (
    <div>
      <PageHeader eyebrow="Finance" title="Expenses" sub="Petty cash and operating expenses with bill photos, approval flow and category budgets." actions={<button className="btn btn-primary" onClick={() => setOpen(true)}><Plus size={15} />Add expense</button>} />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-5"><Stat label="Expenses MTD" value={compact(108460)} /><Stat label="Petty cash balance" value={rupee(7140)} tone="saffron" /><Stat label="Awaiting approval" value="3" tone="chili" /><Stat label="Missing bills" value="1" tone="plum" /></div>
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_340px] gap-5">
        <Card pad={false}><table className="tbl w-full"><thead><tr><th>Date</th><th>Expense</th><th>Category</th><th>By</th><th>Mode</th><th>Bill</th><th className="!text-right">Amount</th></tr></thead>
          <tbody>{expenses.map((x) => <tr key={x.id}><td className="text-sub">{x.date}</td><td className="font-medium">{x.head}</td><td><Badge>{x.cat}</Badge></td><td className="text-sub">{x.by}</td><td>{x.mode}</td><td>{x.bill ? <Receipt size={14} className="text-brand-600" /> : <Badge tone="red">missing</Badge>}</td><td className="text-right num font-semibold">{rupee(x.amount)}</td></tr>)}</tbody></table></Card>
        <Card title="Budget vs actual">{[['Utilities', 79600, 90000], ['Maintenance', 11000, 15000], ['Marketing', 15000, 40000], ['Staff welfare', 2860, 8000]].map(([l, a, b]) => <div key={l as string} className="mb-3.5"><div className="flex justify-between text-[12.5px] mb-1"><span>{l}</span><span className="num text-sub">{compact(a as number)} / {compact(b as number)}</span></div><div className="h-1.5 rounded-full bg-sunken overflow-hidden"><div className={cn('h-full rounded-full', (a as number) / (b as number) > 0.85 ? 'bg-chili-500' : 'bg-brand-500')} style={{ width: `${((a as number) / (b as number)) * 100}%` }} /></div></div>)}</Card>
      </div>
      <Drawer open={open} onClose={() => setOpen(false)} title="Add expense" footer={<button className="btn btn-primary" onClick={() => { setOpen(false); toast('Expense submitted for approval') }}>Submit</button>}>
        <div className="space-y-4"><Field label="What for"><input className="input" /></Field><div className="grid grid-cols-2 gap-3"><Field label="Amount"><input className="input" /></Field><Field label="Category"><select className="input"><option>Utilities</option><option>Maintenance</option><option>Marketing</option><option>Staff welfare</option></select></Field></div><Field label="Paid via"><select className="input"><option>Petty cash</option><option>UPI</option><option>Bank</option></select></Field><Field label="Outlet"><select className="input">{outlets.map((o) => <option key={o.id}>{o.name}</option>)}</select></Field><Field label="Bill photo"><div className="h-28 rounded-xl border border-dashed border-line grid place-items-center text-faint text-[12.5px]">Tap to snap or upload</div></Field></div>
      </Drawer>
    </div>
  )
}
