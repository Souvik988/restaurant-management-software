import { useMemo, useState } from 'react'
import { act, addToOrder, createOrder, fireKot, live, payOrder, reload } from '@/lib/actions'
import { useSession } from '@/lib/session'
import { Minus, Plus, Search, Trash2, StickyNote, UserRound, Percent, Printer, Send, Wallet, Smartphone, CreditCard, Banknote, Split, Sparkles, X, Check, Gift, Utensils, ShoppingBag, Bike, ChevronDown } from 'lucide-react'
import { menu, categories, tables, customers, modifiers, type MenuItem } from '@/data/mock'
import { cn, rupee } from '@/lib/utils'
import { DishTile, Modal, toast, Badge } from '@/components/ui'
import { stickerOf } from '@/lib/brain'
const CATC = ['bg-haldi-300','bg-sky2-200','bg-plum-200','bg-leaf-200','bg-tang-200','bg-[#FFE0B8]','bg-[#C9B6F2]']

type Line = { key: string; item: MenuItem; qty: number; note?: string; mods: string[]; sent?: boolean }
type Mode = 'Dine-in' | 'Takeaway' | 'Delivery'

export default function POS() {
  const { outletId } = useSession()
  const [orderId, setOrderId] = useState<string | null>(null)
  const [serverTotal, setServerTotal] = useState<number | null>(null)   // rupees, from the server's own bill
  const [busy, setBusy] = useState(false)
  const [cat, setCat] = useState('All')
  const [q, setQ] = useState('')
  const [mode, setMode] = useState<Mode>('Dine-in')
  const [table, setTable] = useState(() => (live() ? tables.find((t) => t.status === 'free')?.name ?? tables[0]?.name ?? '' : 'T6'))
  const [lines, setLines] = useState<Line[]>(() => live() ? [] : [
    { key: 'a', item: menu[0], qty: 1, mods: ['Medium'], sent: true },
    { key: 'b', item: menu[10], qty: 2, mods: [], sent: true },
    { key: 'c', item: menu[21], qty: 4, mods: [] },
  ])
  const [cust, setCust] = useState<typeof customers[number] | null>(live() ? null : customers[3])
  const [modFor, setModFor] = useState<MenuItem | null>(null)
  const [picked, setPicked] = useState<Record<string, string>>({})
  const openMods = (m: MenuItem) => { const d: Record<string, string> = {}; modifiers.slice(0, 3).forEach((g) => { d[g.group] = g.type === 'Multi' ? '' : g.options[Math.min(1, g.options.length - 1)] }); setPicked(d); setModFor(m) }
  const [pay, setPay] = useState(false)
  const [disc, setDisc] = useState(0)
  const [pickTable, setPickTable] = useState(false)

  const items = useMemo(() => menu.filter((m) => (cat === 'All' || m.cat === cat) && m.name.toLowerCase().includes(q.toLowerCase())), [cat, q])
  const sub = lines.reduce((a, l) => a + l.item.price * l.qty, 0)
  const discount = Math.round((sub * disc) / 100)
  const service = mode === 'Dine-in' ? Math.round((sub - discount) * 0.05) : 0
  const pack = mode !== 'Dine-in' ? lines.reduce((a, l) => a + l.qty * 10, 0) : 0
  const taxable = sub - discount + service + pack
  const gst = Math.round(taxable * 0.05)
  const total = Math.round(taxable + gst)
  const unsent = lines.filter((l) => !l.sent).length

  const add = (m: MenuItem, mods: string[] = []) => {
    if (!m.available) return toast(`${m.name} is 86'd`, 'hot')
    setLines((ls) => {
      const ex = ls.find((l) => l.item.id === m.id && !l.sent && l.mods.join() === mods.join())
      if (ex) return ls.map((l) => (l === ex ? { ...l, qty: l.qty + 1 } : l))
      return [...ls, { key: Math.random().toString(36).slice(2), item: m, qty: 1, mods }]
    })
  }
  const bump = (key: string, d: number) => setLines((ls) => ls.flatMap((l) => (l.key !== key ? [l] : l.qty + d <= 0 ? [] : [{ ...l, qty: l.qty + d }])))
  /** Live: create the real order (or add to the open one), fire the kitchen ticket. Demo: local only. */
  const sendKOT = async (): Promise<string | null> => {
    if (!live()) { if (!unsent) return null; setLines((ls) => ls.map((l) => ({ ...l, sent: true }))); toast(`KOT #2058 sent · ${unsent} item${unsent > 1 ? 's' : ''} → Tandoor, Curry`); return null }
    if (!unsent || busy) return orderId
    setBusy(true)
    const fresh = lines.filter((l) => !l.sent).map((l) => ({ itemId: l.item.id, qty: l.qty, note: l.mods.join(', ') || undefined }))
    const tableId = mode === 'Dine-in' ? tables.find((t) => t.name === table)?.id : undefined
    const order = await act(() => (orderId ? addToOrder(orderId, fresh) : createOrder({ outletId: outletId!, mode, tableId, customerId: cust?.id, lines: fresh })), () => reload(outletId!, 'tickets', 'tables'))
    if (!order) { setBusy(false); return null }
    const k = await act(() => fireKot(order.id))
    setOrderId(order.id); setServerTotal(order.total_paise / 100)
    setLines((ls) => ls.map((l) => ({ ...l, sent: true })))
    toast(`Order #${order.number} sent to kitchen · ${k?.kots?.length ?? 1} ticket${(k?.kots?.length ?? 1) > 1 ? 's' : ''}`)
    setBusy(false); return order.id
  }

  return (
    <div className="h-full flex bg-bg">
      {/* Category rail */}
      <div className="w-[156px] shrink-0 border-r-[1.5px] border-edge kraft overflow-y-auto py-3 px-2 hidden md:block">
        {['All', ...categories].map((c, ci) => (
          <button key={c} onClick={() => setCat(c)} className={cn('w-full text-left px-3 py-2.5 rounded-xl text-[13px] mb-1.5 transition border-[1.5px] font-semibold', cat === c ? 'bg-brand-500 text-white border-edge shadow-[2px_2px_0_#17110E] -translate-y-0.5' : cn(CATC[ci % CATC.length], 'border-edge/30 text-ink hover:-translate-y-0.5'))}>
            {c}<span className={cn('block text-[10.5px]', cat === c ? 'text-white/70' : 'opacity-60')}>{c === 'All' ? menu.length : menu.filter((m) => m.cat === c).length} items</span>
          </button>
        ))}
      </div>

      {/* Items */}
      <div className="flex-1 min-w-0 flex flex-col">
        <div className="flex items-center gap-3 p-4 border-b border-line bg-surface">
          <label className="relative flex-1 max-w-md">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
            <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search dish or type short code (e.g. BC, DM)…" className="input h-10 pl-9" />
          </label>
          <div className="hidden lg:flex items-center gap-1.5 text-[11.5px] text-faint">
            {[['F2', 'New'], ['F4', 'KOT'], ['F8', 'Bill'], ['F9', 'Pay']].map(([k, l]) => <span key={k} className="flex items-center gap-1"><kbd className="font-mono border border-line rounded px-1 bg-sunken">{k}</kbd>{l}</span>)}
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5 gap-3">
            {items.map((m) => (
              <button key={m.id} onClick={() => (['Mains', 'Tandoor'].includes(m.cat) && m.available ? openMods(m) : add(m))}
                className={cn('card p-3 text-left transition hover:shadow-lift hover:-translate-y-1 active:scale-[.96] relative group animate-popin', !m.available && 'opacity-50 grayscale')}>
                <div className="flex items-start gap-3">
                  {stickerOf(m) ? <img src={stickerOf(m)!} alt="" className="w-12 h-12 object-contain stk transition group-hover:scale-110 group-hover:-rotate-6" /> : <DishTile id={m.id} name={m.name} hue={m.hue} size={42} />}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start gap-1.5"><span className={cn('mt-0.5', m.veg ? 'veg' : 'nonveg')} /><span className="text-[13px] font-medium leading-snug line-clamp-2">{m.name}</span></div>
                  </div>
                </div>
                <div className="flex items-center justify-between mt-3">
                  <span className="font-semibold num">{rupee(m.price)}</span>
                  {!m.available ? <Badge tone="red">86’d</Badge> : m.tags[0] ? <span className="text-[10.5px] text-chili-600 dark:text-chili-300 font-medium">{m.tags[0]}</span> : <span className="text-[10.5px] text-faint">{m.prep}m</span>}
                </div>
                {lines.find((l) => l.item.id === m.id) && <span className="absolute -top-2 -right-2 min-w-[22px] h-[22px] px-1 rounded-full bg-brand-500 border-[1.5px] border-edge text-white text-[11px] font-bold grid place-items-center animate-popin">{lines.filter((l) => l.item.id === m.id).reduce((a, l) => a + l.qty, 0)}</span>}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Ticket */}
      <aside className="w-[400px] shrink-0 border-l border-line bg-surface flex flex-col">
        <div className="p-4 border-b border-line space-y-3">
          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-sunken">
            {([['Dine-in', Utensils], ['Takeaway', ShoppingBag], ['Delivery', Bike]] as const).map(([m, I]) => (
              <button key={m} onClick={() => setMode(m)} className={cn('h-9 rounded-lg text-[13px] font-medium flex items-center justify-center gap-1.5 transition', mode === m ? 'bg-surface shadow-card text-ink' : 'text-sub')}><I size={14} />{m}</button>
            ))}
          </div>
          <div className="flex gap-2">
            {mode === 'Dine-in' && (
              <button onClick={() => setPickTable(true)} className="btn btn-outline flex-1 justify-between"><span>Table <b>{table}</b> · 4 pax</span><ChevronDown size={14} /></button>
            )}
            <button className="btn btn-outline flex-1 justify-start min-w-0" onClick={() => setCust(cust ? null : customers[3])}>
              <UserRound size={15} className="shrink-0" />
              {cust ? <span className="truncate text-left"><b>{cust.name.split(' ')[0]}</b> · {cust.points} pts</span> : 'Add guest (phone)'}
            </button>
          </div>
          {cust && <div className="flex items-center gap-2 text-[11.5px] rounded-lg bg-saffron-50 dark:bg-saffron-700/20 text-saffron-700 dark:text-saffron-300 px-2.5 py-1.5"><Gift size={13} />{cust.segment} guest · {cust.visits} visits · usually orders <b className="truncate">{cust.fav}</b></div>}
        </div>

        <div className="flex-1 overflow-y-auto">
          {lines.map((l) => (
            <div key={l.key} className={cn('px-4 py-3 border-b border-line/70 group', l.sent && 'bg-sunken/40')}>
              <div className="flex items-start gap-2.5">
                <span className={cn('mt-1', l.item.veg ? 'veg' : 'nonveg')} />
                <div className="flex-1 min-w-0">
                  <div className="text-[13px] font-medium leading-snug">{l.item.name}</div>
                  <div className="text-[11.5px] text-faint">{[...l.mods, l.note].filter(Boolean).join(' · ') || rupee(l.item.price)}{l.sent && <span className="ml-1.5 text-brand-600 dark:text-brand-300 font-medium">· KOT sent</span>}</div>
                </div>
                <div className="flex items-center gap-1 border border-line rounded-lg">
                  <button onClick={() => bump(l.key, -1)} className="w-7 h-7 grid place-items-center text-sub hover:text-chili-600"><Minus size={13} /></button>
                  <span className="w-5 text-center text-[13px] font-semibold num">{l.qty}</span>
                  <button onClick={() => bump(l.key, 1)} className="w-7 h-7 grid place-items-center text-sub hover:text-brand-600"><Plus size={13} /></button>
                </div>
                <span className="w-16 text-right text-[13px] font-semibold num">{rupee(l.item.price * l.qty)}</span>
              </div>
              <div className="hidden group-hover:flex gap-3 mt-1.5 ml-6 text-[11.5px] text-faint">
                <button className="hover:text-ink flex items-center gap-1" onClick={() => setLines((ls) => ls.map((x) => (x.key === l.key ? { ...x, note: 'Less spicy' } : x)))}><StickyNote size={11} />Note</button>
                <button className="hover:text-chili-600 flex items-center gap-1" onClick={() => bump(l.key, -l.qty)}><Trash2 size={11} />{l.sent ? 'Void (needs reason)' : 'Remove'}</button>
              </div>
            </div>
          ))}
          {!lines.length && <div className="text-center text-sub text-[13px] py-16">Tap dishes to start the order</div>}
          {lines.length > 0 && (
            <div className="m-4 rounded-xl border border-dashed border-brand-300 bg-brand-50/60 dark:bg-brand-900/20 p-3 text-[12.5px] flex gap-2.5">
              <Sparkles size={15} className="text-brand-600 shrink-0 mt-0.5" />
              <div className="flex-1"><b>Smart upsell:</b> 78% of tables with Butter Chicken add <b>Garlic Naan</b>. <button onClick={() => add(menu[22])} className="text-brand-700 dark:text-brand-300 font-semibold ml-1">+ Add ₹99</button></div>
            </div>
          )}
        </div>

        <div className="border-t border-line p-4 space-y-1.5 text-[13px] bg-sunken/30">
          <Row l="Subtotal" v={rupee(sub)} />
          <div className="flex items-center justify-between">
            <span className="text-sub flex items-center gap-2">Discount
              {[0, 5, 10, 15].map((d) => <button key={d} onClick={() => setDisc(d)} className={cn('px-1.5 h-5 rounded text-[11px] border', disc === d ? 'bg-ink text-bg border-ink' : 'border-line text-faint')}>{d}%</button>)}
            </span>
            <span className="num text-chili-600">{discount ? `−${rupee(discount)}` : '—'}</span>
          </div>
          {service > 0 && <Row l="Service charge 5% (optional)" v={rupee(service)} />}
          {pack > 0 && <Row l="Packaging" v={rupee(pack)} />}
          <Row l="CGST 2.5% + SGST 2.5%" v={rupee(gst)} />
          <div className="flex items-end justify-between pt-2 mt-1 border-t border-line"><span className="font-semibold">Total payable</span><span className="text-[24px] font-semibold num tracking-tight">{rupee(total)}</span></div>
        </div>
        <div className="p-4 pt-0 grid grid-cols-3 gap-2 bg-sunken/30">
          <button onClick={() => sendKOT()} className={cn('btn h-11 col-span-1', unsent ? 'btn-primary' : 'btn-outline')}><Send size={15} />KOT{unsent ? ` (${unsent})` : ''}</button>
          <button onClick={() => toast('Bill #8814 printed · Counter printer')} className="btn btn-outline h-11"><Printer size={15} />Bill</button>
          <button onClick={async () => { if (live() && unsent) await sendKOT(); if (!live() || lines.length) setPay(true) }} className="btn btn-hot h-11"><Wallet size={15} />Pay</button>
        </div>
      </aside>

      <Modal open={!!modFor} onClose={() => setModFor(null)} title={modFor?.name ?? ''} width={480}
        footer={<><button className="btn btn-ghost" onClick={() => { add(modFor!); setModFor(null) }}>Skip</button><button className="btn btn-primary" onClick={() => { add(modFor!, modifiers.slice(0, 3).flatMap((g) => (picked[g.group] ?? '').split('|')).filter(Boolean)); setModFor(null) }}><Check size={15} />Add to order</button></>}>
        {modifiers.slice(0, 3).map((g) => (
          <div key={g.group} className="mb-4">
            <div className="flex items-center gap-2 mb-2 text-[13px] font-medium">{g.group}{g.required && <Badge tone="red">Required</Badge>}<span className="text-faint text-[11.5px]">{g.type} choice</span></div>
            <div className="flex flex-wrap gap-2">{g.options.map((o, i) => <button type="button" key={o} onClick={() => setPicked((p) => { if (g.type !== 'Multi') return { ...p, [g.group]: o }; const cur = (p[g.group] ?? '').split('|').filter(Boolean); return { ...p, [g.group]: (cur.includes(o) ? cur.filter((x) => x !== o) : [...cur, o]).join('|') } })} className={cn('h-9 px-3 rounded-lg border text-[13px] cursor-pointer', (g.type === 'Multi' ? (picked[g.group] ?? '').split('|').includes(o) : picked[g.group] === o) ? 'border-brand-500 bg-brand-50 text-brand-800 dark:bg-brand-900/40 dark:text-brand-100' : 'border-line')}>{o}</button>)}</div>
          </div>
        ))}
      </Modal>

      <Modal open={pickTable} onClose={() => setPickTable(false)} title="Choose table" width={620}>
        <div className="grid grid-cols-6 gap-2">
          {tables.map((t) => (
            <button key={t.id} onClick={() => { setTable(t.name); setPickTable(false) }} className={cn('h-14 rounded-lg border text-[13px] font-semibold', t.status === 'free' ? 'border-brand-300 bg-brand-50 text-brand-700 dark:bg-brand-900/30 dark:text-brand-200' : 'border-line text-faint', table === t.name && 'ring-2 ring-chili-400')}>
              {t.name}<span className="block text-[10px] font-normal">{t.status === 'free' ? `${t.seats} seats` : t.status}</span>
            </button>
          ))}
        </div>
      </Modal>

      <PayModal open={pay} total={serverTotal ?? total} onClose={() => setPay(false)} onDone={async (method) => {
        if (live() && orderId) {
          const r = await act(() => payOrder(orderId, method, Math.round((serverTotal ?? total) * 100)), () => reload(outletId!, 'tickets', 'tables'))
          if (!r) return
          toast(`Paid ${rupee(serverTotal ?? total)} · Table ${table} will be cleaned`)
          setOrderId(null); setServerTotal(null)
        } else toast(`Paid ${rupee(total)} · Table ${table} freed · e-bill sent on WhatsApp`)
        setPay(false); setLines([]); setDisc(0)
      }} />
    </div>
  )
}

const Row = ({ l, v }: { l: string; v: string }) => <div className="flex justify-between"><span className="text-sub">{l}</span><span className="num">{v}</span></div>

function PayModal({ open, total, onClose, onDone }: { open: boolean; total: number; onClose: () => void; onDone: (method: string) => void }) {
  const [m, setM] = useState('UPI')
  const [tip, setTip] = useState(0)
  const modes = [['UPI', Smartphone], ['Card', CreditCard], ['Cash', Banknote], ['Wallet', Wallet], ['Split', Split]] as const
  return (
    <Modal open={open} onClose={onClose} title="Settle bill" width={560}
      footer={<><button className="btn btn-ghost" onClick={onClose}>Cancel</button><button className="btn btn-hot h-10 px-5" onClick={() => onDone(({ UPI: 'upi', Card: 'card', Cash: 'cash', Wallet: 'wallet', Split: 'upi' } as Record<string, string>)[m] ?? 'cash')}><Check size={16} />Confirm {rupee(total + tip)}</button></>}>
      <div className="text-center py-3">
        <div className="text-faint text-[12px]">Amount due</div>
        <div className="text-[40px] font-display font-semibold num">{rupee(total + tip)}</div>
      </div>
      <div className="grid grid-cols-5 gap-2 mb-4">
        {modes.map(([k, I]) => (
          <button key={k} onClick={() => setM(k)} className={cn('h-16 rounded-xl border flex flex-col items-center justify-center gap-1 text-[12.5px] font-medium transition', m === k ? 'border-brand-600 bg-brand-50 text-brand-800 dark:bg-brand-900/40 dark:text-brand-100 ring-4 ring-brand-500/10' : 'border-line text-sub hover:bg-sunken')}><I size={18} />{k}</button>
        ))}
      </div>
      {m === 'UPI' && (
        <div className="flex items-center gap-4 p-4 rounded-xl bg-sunken">
          <div className="w-24 h-24 rounded-lg bg-white p-2 grid grid-cols-8 gap-[2px]">{Array.from({ length: 64 }, (_, i) => <span key={i} className={(i * 37) % 5 < 2 || [0, 1, 8, 9, 6, 7, 14, 15, 48, 49, 56, 57].includes(i) ? 'bg-black' : ''} />)}</div>
          <div className="text-[13px]"><div className="font-semibold">Dynamic UPI QR</div><div className="text-sub">Shown on customer display & printed on bill. Auto-confirms on payment.</div><div className="mt-2 flex items-center gap-1.5 text-saffron-700 dark:text-saffron-300"><span className="w-2 h-2 rounded-full bg-saffron-400 animate-pulse" />Waiting for payment…</div></div>
        </div>
      )}
      {m === 'Cash' && (
        <div className="grid grid-cols-4 gap-2">{[total, Math.ceil(total / 500) * 500, Math.ceil(total / 1000) * 1000, 5000].map((v, i) => <button key={i} className="btn btn-outline h-11">{rupee(v)}<span className="text-faint text-[11px]">{v > total ? `−${rupee(v - total)}` : 'exact'}</span></button>)}</div>
      )}
      {m === 'Split' && (
        <div className="space-y-2">{['Guest 1', 'Guest 2', 'Guest 3', 'Guest 4'].map((g, i) => <div key={g} className="flex items-center gap-3 p-2.5 rounded-lg border border-line"><span className="flex-1 text-[13px]">{g}</span><Badge>{['UPI', 'Card', 'UPI', 'Cash'][i]}</Badge><span className="num font-semibold">{rupee(Math.round(total / 4))}</span></div>)}</div>
      )}
      <div className="mt-4 flex items-center gap-2 text-[13px]"><span className="text-sub mr-1">Tip</span>{[0, 50, 100, Math.round(total * 0.1)].map((t) => <button key={t} onClick={() => setTip(t)} className={cn('h-8 px-3 rounded-lg border text-[12.5px]', tip === t ? 'border-ink bg-ink text-bg' : 'border-line')}>{t ? rupee(t) : 'None'}</button>)}</div>
      <label className="mt-4 flex items-center gap-2 text-[12.5px] text-sub"><input type="checkbox" defaultChecked className="accent-brand-600" />Send e-bill + feedback link on WhatsApp</label>
    </Modal>
  )
}
