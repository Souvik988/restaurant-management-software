import { useMemo, useState } from 'react'
import { CalendarClock, Plus, Phone, MessageCircle, Users, Clock3, Download, Filter, Printer, RotateCcw, Eye, Cake, Armchair } from 'lucide-react'
import { PageHeader, Card, Badge, Status, Segmented, SearchBox, Stat, Drawer, Field, toast, Avatar } from '@/components/ui'
import { reservations as seed, onlineOrders, tables, menu, type Reservation } from '@/data/mock'
import { cn, rupee, rng, pick, between } from '@/lib/utils'

/* ═════════════════════════ Reservations & Waitlist ═════════════════════════ */
const slots = ['18:00', '18:30', '19:00', '19:30', '20:00', '20:30', '21:00', '21:30', '22:00', '22:30']
export function Reservations() {
  const [list, setList] = useState(seed)
  const [view, setView] = useState<'timeline' | 'list'>('timeline')
  const [open, setOpen] = useState(false)
  const wait = list.filter((r) => r.status === 'waitlist')
  const book = list.filter((r) => r.status !== 'waitlist')
  const set = (id: string, status: Reservation['status']) => { setList((l) => l.map((r) => (r.id === id ? { ...r, status } : r))); toast(`Marked ${status}`) }
  const assignable = tables.filter((t) => t.section !== 'Bar').slice(0, 16)

  return (
    <div>
      <PageHeader eyebrow="Service" title="Reservations & Waitlist" sub="Bookings from phone, website, own app, Zomato Dining, EazyDiner and District in one book — with SMS/WhatsApp confirmations and smart table assignment."
        actions={<><Segmented value={view} onChange={setView} options={[{ value: 'timeline', label: 'Timeline' }, { value: 'list', label: 'List' }]} /><button className="btn btn-outline"><Users size={15} />Add to waitlist</button><button className="btn btn-primary" onClick={() => setOpen(true)}><Plus size={15} />New booking</button></>} />
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-5 stagger">
        <Stat label="Covers booked tonight" value="94" delta={18} hint="vs last Wed" />
        <Stat label="Bookings" value={book.length} hint={`${book.filter((b) => b.status === 'confirmed').length} upcoming`} />
        <Stat label="Waitlist" value={wait.length} hint="quoted 15–20m" tone="saffron" />
        <Stat label="No-show rate (30d)" value="6.2%" delta={-1.4} tone="chili" />
        <Stat label="Avg turn time" value="68m" hint="fine dine target 75m" tone="plum" />
      </div>

      <div className="grid grid-cols-1 2xl:grid-cols-[1fr_340px] gap-5">
        {view === 'timeline' ? (
          <Card title="Tonight’s book" sub="Drag-free timeline · each block is a 90-min seating" pad={false}>
            <div className="overflow-x-auto">
              <div className="min-w-[900px]">
                <div className="grid border-b border-line" style={{ gridTemplateColumns: `80px repeat(${slots.length}, 1fr)` }}>
                  <div />{slots.map((s) => <div key={s} className="text-[11px] text-faint font-mono py-2 border-l border-line/60 pl-2">{s}</div>)}
                </div>
                {assignable.map((t) => {
                  const rs = book.filter((r) => r.table === t.name)
                  return (
                    <div key={t.id} className="grid border-b border-line/60 h-12 relative" style={{ gridTemplateColumns: `80px repeat(${slots.length}, 1fr)` }}>
                      <div className="px-4 flex items-center text-[12.5px] font-semibold">{t.name}<span className="text-faint font-normal ml-1">· {t.seats}</span></div>
                      {slots.map((s) => <div key={s} className="border-l border-line/40" />)}
                      {rs.map((r) => {
                        const idx = slots.indexOf(r.time.replace(':15', ':00').replace(':45', ':30'))
                        if (idx < 0) return null
                        const left = `calc(80px + (100% - 80px) * ${idx / slots.length})`
                        const width = `calc((100% - 80px) * ${3 / slots.length} - 6px)`
                        return (
                          <div key={r.id} className={cn('absolute top-1.5 bottom-1.5 rounded-lg px-2.5 flex items-center gap-2 text-[11.5px] font-medium border shadow-card overflow-hidden',
                            r.status === 'seated' ? 'bg-brand-600 text-white border-brand-700' : r.status === 'arrived' ? 'bg-sky2-50 text-sky2-600 border-sky2-400/40' : r.status === 'no-show' ? 'bg-chili-50 text-chili-700 border-chili-200 line-through' : r.status === 'cancelled' ? 'bg-sunken text-faint border-line line-through' : 'bg-saffron-50 text-saffron-700 border-saffron-300 dark:bg-saffron-700/20 dark:text-saffron-300')} style={{ left, width }}>
                            <span className="truncate">{r.name} · {r.pax}p</span>{r.occasion && <Cake size={12} className="shrink-0" />}
                          </div>
                        )
                      })}
                    </div>
                  )
                })}
              </div>
            </div>
          </Card>
        ) : (
          <Card pad={false}>
            <table className="tbl w-full">
              <thead><tr><th>Time</th><th>Guest</th><th>Pax</th><th>Table</th><th>Source</th><th>Notes</th><th>Status</th><th /></tr></thead>
              <tbody>
                {book.map((r) => (
                  <tr key={r.id}>
                    <td className="font-mono">{r.time}</td>
                    <td><div className="flex items-center gap-2.5"><Avatar name={r.name} size={28} /><div><div className="font-medium">{r.name}</div><div className="text-[11.5px] text-faint">{r.phone}</div></div></div></td>
                    <td>{r.pax}</td><td>{r.table ?? '—'}</td><td><Badge>{r.source}</Badge></td><td className="text-sub max-w-[200px] truncate">{r.occasion ?? '—'}</td><td><Status s={r.status} /></td>
                    <td><div className="flex gap-1 justify-end">{r.status === 'confirmed' && <button className="btn btn-outline btn-sm" onClick={() => set(r.id, 'seated')}>Seat</button>}<button className="btn btn-ghost btn-sm btn-icon"><MessageCircle size={14} /></button></div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        )}

        <div className="space-y-5">
          <Card title="Waitlist" sub="Live queue · SMS when table is ready" action={<Badge tone="amber">{wait.length} waiting</Badge>}>
            {wait.map((r, i) => (
              <div key={r.id} className="flex items-center gap-3 py-3 border-t border-line first:border-0 first:pt-0">
                <span className="w-8 h-8 rounded-full bg-saffron-100 text-saffron-700 grid place-items-center font-bold text-[13px]">{i + 1}</span>
                <div className="flex-1 min-w-0"><div className="text-[13px] font-medium">{r.name}</div><div className="text-[11.5px] text-faint">{r.pax} pax · waiting {12 + i * 6}m · quoted 20m</div></div>
                <button className="btn btn-primary btn-sm" onClick={() => set(r.id, 'seated')}><Armchair size={13} />Seat</button>
              </div>
            ))}
          </Card>
          <Card title="Booking channels" sub="Last 30 days">
            {[['Own App + Website', 38], ['Phone / Walk-in', 27], ['Zomato Dining', 18], ['EazyDiner', 9], ['District', 5], ['Instagram DM', 3]].map(([l, v]) => (
              <div key={l} className="flex items-center gap-3 py-1.5 text-[12.5px]"><span className="flex-1 text-sub">{l}</span><div className="w-28 h-1.5 rounded-full bg-sunken overflow-hidden"><div className="h-full bg-brand-500" style={{ width: `${(v as number) * 2.5}%` }} /></div><span className="w-8 text-right font-semibold num">{v}%</span></div>
            ))}
          </Card>
        </div>
      </div>

      <Drawer open={open} onClose={() => setOpen(false)} title="New booking" sub="Guest gets a WhatsApp confirmation with a manage link"
        footer={<><button className="btn btn-ghost" onClick={() => setOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={() => { setOpen(false); toast('Booking confirmed · WhatsApp sent') }}>Confirm booking</button></>}>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3"><Field label="Guest phone"><input className="input" placeholder="+91" /></Field><Field label="Name"><input className="input" /></Field></div>
          <div className="grid grid-cols-3 gap-3"><Field label="Date"><input className="input" type="date" defaultValue="2026-12-09" /></Field><Field label="Time"><select className="input">{slots.map((s) => <option key={s}>{s}</option>)}</select></Field><Field label="Guests"><input className="input" type="number" defaultValue={4} /></Field></div>
          <Field label="Preferred area"><div className="flex flex-wrap gap-2">{['Any', 'Main Hall', 'Terrace', 'Private Dining', 'Bar'].map((a, i) => <button key={a} className={cn('h-8 px-3 rounded-lg border text-[12.5px]', i === 0 ? 'border-brand-500 bg-brand-50 text-brand-800 dark:bg-brand-900/40 dark:text-brand-100' : 'border-line')}>{a}</button>)}</div></Field>
          <Field label="Occasion"><div className="flex flex-wrap gap-2">{['Birthday', 'Anniversary', 'Business', 'Date night', 'None'].map((a) => <button key={a} className="h-8 px-3 rounded-lg border border-line text-[12.5px]">{a}</button>)}</div></Field>
          <Field label="Notes for the team"><textarea className="input h-20 py-2" placeholder="Allergies, high chair, cake…" /></Field>
          <Field label="Deposit" hint="Optional pre-payment link to reduce no-shows"><select className="input"><option>No deposit</option><option>₹500 per guest via UPI link</option></select></Field>
          <div className="rounded-xl bg-brand-50 dark:bg-brand-900/30 p-3 text-[12.5px]"><b>Suggested table: T6</b> (6 seats, free 19:30–21:30). Best fit for party size; keeps T11 for the 20:30 walk-in peak.</div>
        </div>
      </Drawer>
    </div>
  )
}

/* ═════════════════════════ All orders ═════════════════════════ */
const r = rng(99)
const allOrders = Array.from({ length: 40 }, (_, i) => {
  const ch = pick(r, ['Dine-in', 'Dine-in', 'Takeaway', 'Swiggy', 'Zomato', 'Own App', 'Website'])
  const amt = between(r, 240, 6800)
  return {
    id: `#${8813 - i}`, time: `${21 - Math.floor(i / 5)}:${String(between(r, 0, 59)).padStart(2, '0')}`, ch, table: ch === 'Dine-in' ? pick(r, tables).name : '—',
    items: between(r, 1, 9), amount: amt, pay: pick(r, ['UPI', 'Card', 'Cash', 'Online', 'Split']),
    status: pick(r, ['Paid', 'Paid', 'Paid', 'Paid', 'Running', 'Cancelled', 'Refunded']), by: pick(r, ['Vikram', 'Rahul', 'Sneha', 'System']),
  }
})
export function Orders() {
  const [q, setQ] = useState('')
  const [ch, setCh] = useState('All')
  const [sel, setSel] = useState<(typeof allOrders)[number] | null>(null)
  const rows = useMemo(() => allOrders.filter((o) => (ch === 'All' || o.ch === ch) && `${o.id} ${o.table} ${o.by}`.toLowerCase().includes(q.toLowerCase())), [q, ch])
  return (
    <div>
      <PageHeader eyebrow="Service" title="All Orders" sub="Every bill across dine-in, takeaway, delivery apps, own app and website — searchable, reprintable, auditable."
        actions={<><button className="btn btn-outline"><Download size={15} />Export</button><button className="btn btn-outline"><Filter size={15} />Filters</button></>} />
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-5">
        <Stat label="Bills today" value="412" /><Stat label="Running" value="21" tone="saffron" /><Stat label="Cancelled" value="6" hint="₹4,210" tone="chili" /><Stat label="Refunds" value="2" hint="₹1,380" tone="chili" /><Stat label="Complimentary" value="4" hint="manager approved" tone="plum" />
      </div>
      <Card pad={false}>
        <div className="flex flex-wrap items-center gap-3 p-4 border-b border-line">
          <SearchBox value={q} onChange={setQ} placeholder="Bill no, table, staff…" className="w-72" />
          <Segmented value={ch} onChange={setCh} options={['All', 'Dine-in', 'Takeaway', 'Swiggy', 'Zomato', 'Own App', 'Website']} />
        </div>
        <div className="overflow-x-auto">
          <table className="tbl w-full">
            <thead><tr><th>Bill</th><th>Time</th><th>Channel</th><th>Table</th><th>Items</th><th>Payment</th><th>By</th><th>Status</th><th className="!text-right">Amount</th><th /></tr></thead>
            <tbody>
              {rows.map((o) => (
                <tr key={o.id} className="cursor-pointer" onClick={() => setSel(o)}>
                  <td className="font-mono font-semibold">{o.id}</td><td className="font-mono text-sub">{o.time}</td><td><Badge tone={o.ch === 'Swiggy' || o.ch === 'Zomato' ? 'red' : o.ch === 'Dine-in' ? 'green' : 'blue'}>{o.ch}</Badge></td>
                  <td>{o.table}</td><td>{o.items}</td><td>{o.pay}</td><td className="text-sub">{o.by}</td><td><Status s={o.status} /></td><td className="text-right font-semibold num">{rupee(o.amount)}</td>
                  <td><button className="btn btn-ghost btn-sm btn-icon"><Eye size={14} /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <Drawer open={!!sel} onClose={() => setSel(null)} title={`Bill ${sel?.id}`} sub={`${sel?.ch} · ${sel?.time} · by ${sel?.by}`} width={420}
        footer={<><button className="btn btn-outline"><RotateCcw size={15} />Refund</button><button className="btn btn-primary"><Printer size={15} />Reprint</button></>}>
        {sel && <Receipt amount={sel.amount} id={sel.id} />}
      </Drawer>
    </div>
  )
}

export function Receipt({ amount, id }: { amount: number; id: string }) {
  const items = menu.slice(3, 8)
  const sub = Math.round(amount / 1.1)
  return (
    <div className="paper zigzag-b rounded-t-md px-5 pt-5 pb-8 font-mono text-[12px] shadow-ticket mx-auto max-w-[320px]">
      <div className="text-center"><div className="font-bold text-[14px] tracking-widest">SPICE ROUTE KITCHEN</div><div className="opacity-60">Park Street, Kolkata 700016</div><div className="opacity-60">GSTIN 19AAKCS4821M1Z3</div></div>
      <div className="border-t border-dashed border-black/25 my-3" />
      <div className="flex justify-between"><span>Bill {id}</span><span>09/12/26</span></div>
      <div className="border-t border-dashed border-black/25 my-3" />
      {items.map((m, i) => <div key={m.id} className="flex justify-between py-0.5"><span className="truncate pr-2">{(i % 2) + 1} {m.name}</span><span>{((i % 2) + 1) * m.price}</span></div>)}
      <div className="border-t border-dashed border-black/25 my-3" />
      <div className="flex justify-between"><span>Subtotal</span><span>{sub}</span></div>
      <div className="flex justify-between"><span>CGST 2.5%</span><span>{Math.round(sub * 0.025)}</span></div>
      <div className="flex justify-between"><span>SGST 2.5%</span><span>{Math.round(sub * 0.025)}</span></div>
      <div className="flex justify-between font-bold text-[15px] mt-2"><span>TOTAL</span><span>₹{amount}</span></div>
      <div className="text-center mt-4 opacity-60">Scan to pay · Rate us · Thank you!</div>
    </div>
  )
}
