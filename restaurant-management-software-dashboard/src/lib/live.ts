/* Live data layer.
   Screens read plain arrays from '@/data/mock'. After sign-in this module replaces the contents of those arrays
   with real data from the API (same shapes, rupees not paise), then keeps them fresh from the real-time stream.
   Only the screens that depend on a changed dataset re-render, so a cashier's half-built bill is never reset. */
import { useSyncExternalStore } from 'react'
import { api, subscribe } from './api'
import * as M from '@/data/mock'

const rs = (paise: number | null | undefined) => Math.round(Number(paise ?? 0)) / 100
const hue = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7)
const fill = <T,>(target: T[], next: T[]) => { target.length = 0; target.push(...next) }
const CHANNEL: Record<string, M.Channel> = { pos: 'Dine-in', qr: 'Dine-in', takeaway: 'Takeaway', swiggy: 'Swiggy', zomato: 'Zomato', app: 'Own App', website: 'Website', ondc: 'ONDC', magicpin: 'Magicpin' }
const TABLE_STATUS: Record<string, M.TableStatus> = { free: 'free', seated: 'seated', eating: 'mains', bill: 'bill', cleaning: 'dirty', reserved: 'reserved' }
const ONLINE_STATUS: Record<string, M.OnlineOrder['status']> = { placed: 'new', accepted: 'accepted', preparing: 'preparing', ready: 'ready', out_for_delivery: 'picked', completed: 'delivered', cancelled: 'cancelled' }
const courseOf = (cat: string): M.TicketItem['course'] => cat === 'Desserts' ? 'Dessert' : cat === 'Beverages' || cat === 'Bar' ? 'Drink' : cat === 'Starters' || cat === 'Tandoor' ? 'Starter' : 'Main'
const ago = (iso?: string | null) => { if (!iso) return 'Never'; const d = Math.floor((Date.now() - new Date(iso).getTime()) / 864e5); return d <= 0 ? 'Today' : `${d}d ago` }
const clock = (iso: string) => new Date(iso).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false })

/* ───── change tracking: which screens care about which data ───── */
const versions: Record<string, number> = {}
const listeners = new Set<() => void>()
const bump = (...keys: string[]) => { for (const k of keys) versions[k] = (versions[k] ?? 0) + 1; listeners.forEach((l) => l()) }
const DEPS: [string, string[]][] = [
  ['/pass', ['tickets']], ['/kds', ['tickets']], ['/floor', ['tables']], ['/online', ['online']], ['/delivery', ['online']], ['/menu', ['menu']], ['/inventory', ['stock']], ['/stock', ['stock']],
  ['/customers', ['customers']], ['/crm', ['customers']], ['/reservations', ['reservations']], ['/staff', ['staff']], ['/finance', ['money']], ['/expenses', ['money']], ['/reports', ['money', 'menu']],
  ['/outlets', ['outlets']], ['/', ['tickets', 'tables', 'online', 'money', 'outlets']],
]
export const depsFor = (path: string) => (DEPS.find(([p]) => (p === '/' ? path === '/' : path.startsWith(p))) ?? ['', []])[1]
/** A string that changes only when data this route shows has changed. Use it as a React `key`. */
export function useLiveKey(path: string) {
  const deps = depsFor(path)
  return useSyncExternalStore((l) => (listeners.add(l), () => listeners.delete(l)), () => deps.map((d) => versions[d] ?? 0).join('.'))
}

/* ───── loaders: each returns after mutating its arrays ───── */
type Ctx = { outletId: string }
const loaders: Record<string, (c: Ctx) => Promise<void>> = {
  async menu({ outletId }) {
    const [m, eng, rec] = await Promise.all([api.get(`/api/menu?outlet_id=${outletId}`), api.get('/api/insights/menu-engineering?days=30').catch(() => ({ rows: [] })), api.get('/api/recipes').catch(() => ({ data: [] }))])
    for (const k of Object.keys(M.recipes)) delete M.recipes[k]
    for (const l of rec.data) (M.recipes[l.item_id] ??= []).push({ ing: l.ingredient, qty: l.qty, unit: l.unit })
    const sold = new Map<string, number>(eng.rows.map((r: any) => [r.id, r.sold]))
    const cat = new Map<string, string>(m.categories.map((c: any) => [c.id, c.name]))
    fill(M.categories, m.categories.map((c: any) => c.name))
    fill(M.menu, m.items.map((i: any): M.MenuItem => ({ id: i.id, name: i.name, cat: cat.get(i.category_id) ?? 'Other', price: rs(i.effective_price_paise), cost: rs(i.cost_paise), veg: i.veg, station: i.station, sold: sold.get(i.id) ?? 0, prep: i.prep_minutes, rating: 4 + (hue(i.id) % 10) / 10, available: i.sellable, tags: i.tags ?? [], online: true, hue: hue(i.name) })))
    for (const k of Object.keys(M.menuById)) delete (M.menuById as any)[k]
    for (const i of M.menu) (M.menuById as any)[i.id] = i
    bump('menu')
  },
  async tables({ outletId }) {
    const [t, o] = await Promise.all([api.get(`/api/tables?outlet_id=${outletId}`), api.get(`/api/orders?outlet_id=${outletId}&type=dine_in&limit=200`)])
    const live = new Map<string, any>(); for (const x of o.data) if (x.table_name && !['completed', 'cancelled'].includes(x.status)) live.set(x.table_name, x)
    const sections = [...new Set<string>(t.data.map((x: any) => x.section ?? 'Main hall'))]
    fill(M.sections, sections)
    fill(M.tables, t.data.map((x: any): M.Table => {
      const od = live.get(x.name)
      const round = x.seats <= 2, big = x.seats >= 6
      return { id: x.id, name: x.name, section: x.section ?? 'Main hall', seats: x.seats, shape: round ? 'round' : big ? 'rect' : 'square', x: 40 + x.x * 150, y: 40 + x.y * 140, w: big ? 140 : 90, h: 90,
        status: TABLE_STATUS[x.status] ?? 'free', guests: od?.guests ?? 0, since: od ? Math.max(0, Math.round((Date.now() - new Date(od.created_at).getTime()) / 60000)) : 0, server: od ? 'Captain' : '', amount: od ? rs(od.total_paise) : 0 }
    }))
    bump('tables')
  },
  async tickets({ outletId }) {
    const k = await api.get(`/api/kots?outlet_id=${outletId}`)
    fill(M.tickets, k.data.map((x: any): M.Ticket => ({
      id: x.id, no: x.order_number, channel: x.type === 'dine_in' ? 'Dine-in' : CHANNEL[x.channel] ?? 'Takeaway', table: x.table_name ?? undefined, guests: x.guests ?? undefined, server: 'Captain', age: Math.floor(x.age_seconds / 60),
      status: x.status, priority: x.age_seconds > 18 * 60, allergy: undefined,
      items: x.items.filter((i: any) => !i.voided).map((i: any) => ({ id: i.item_id ?? i.id, qty: i.qty, note: i.note ?? undefined, done: i.done, course: courseOf(M.menuById[i.item_id]?.cat ?? '') })),
    })))
    bump('tickets')
  },
  async online({ outletId }) {
    const [o, d] = await Promise.all([api.get(`/api/orders?outlet_id=${outletId}&type=delivery&limit=60`), api.get('/api/deliveries?active=1').catch(() => ({ data: [] }))])
    const riders = new Map<string, string>(d.data.map((x: any) => [x.order_id, x.rider_name]))
    fill(M.onlineOrders, o.data.map((x: any): M.OnlineOrder => ({ id: `#${x.number}`, channel: CHANNEL[x.channel] ?? 'Own App', customer: x.customer_name ?? 'Guest', items: x.item_count, amount: rs(x.total_paise), status: ONLINE_STATUS[x.status] ?? 'new', placed: clock(x.created_at), eta: 25, rider: riders.get(x.id), payment: x.paid_paise >= x.total_paise ? 'Prepaid' : 'COD', area: '', distance: 0, _id: x.id } as any)))
    bump('online')
  },
  async stock({ outletId }) {
    const [s, v] = await Promise.all([api.get(`/api/stock?outlet_id=${outletId}`), api.get('/api/vendors').catch(() => ({ data: [] }))])
    const vc = new Map<string, any>(v.data.map((x: any) => [x.name, x]))
    fill(M.ingredients, s.data.map((x: any): M.Ingredient => ({ id: x.id, name: x.name, cat: vc.get(x.vendor)?.category ?? 'General', unit: x.unit, stock: x.qty, par: x.par, reorder: Math.round(x.par * 0.5), cost: rs(x.cost_paise), supplier: x.vendor ?? '', expiryDays: 0, usage: x.per_day ?? 0, location: 'Main store' })))
    fill(M.suppliers, v.data.map((x: any): M.Supplier => ({ id: x.id, name: x.name, cat: x.category ?? '', rating: x.rating ?? 4, onTime: 90, outstanding: 0, lastPO: '', leadDays: x.lead_days, phone: x.phone ?? '' })))
    bump('stock')
  },
  async customers() {
    const c = await api.get('/api/customers?limit=200')
    fill(M.customers, c.data.map((x: any): M.Customer => {
      const days = x.last_order_at ? Math.floor((Date.now() - new Date(x.last_order_at).getTime()) / 864e5) : 999
      const segment: M.Customer['segment'] = x.visits <= 1 ? 'New' : x.visits >= 10 && days < 30 ? 'Champion' : x.visits >= 5 && days < 60 ? 'Loyal' : days > 90 ? 'Hibernating' : days > 45 ? 'At risk' : 'Promising'
      return { id: x.id, name: x.name, phone: x.phone, visits: x.visits, ltv: rs(x.spend_paise), aov: x.visits ? Math.round(rs(x.spend_paise) / x.visits) : 0, last: ago(x.last_order_at), segment, points: x.points, birthday: x.birthday ?? '', fav: '', channel: 'Dine-in', tags: (x.tags ?? []).map((t: string) => t.toUpperCase()) }
    }))
    bump('customers')
  },
  async reservations({ outletId }) {
    const r = await api.get(`/api/reservations?outlet_id=${outletId}&limit=100`)
    const st: Record<string, M.Reservation['status']> = { booked: 'confirmed', seated: 'seated', completed: 'seated', no_show: 'no-show', cancelled: 'cancelled' }
    fill(M.reservations, r.data.map((x: any): M.Reservation => ({ id: x.id, name: x.customer_name, phone: x.phone ?? '', time: clock(x.at), pax: x.party, table: x.table_name ?? undefined, source: 'Phone', status: st[x.status] ?? 'confirmed', note: x.notes ?? undefined })))
    bump('reservations')
  },
  async staff() {
    const s = await api.get('/api/staff')
    fill(M.staff as any[], s.data.filter((x: any) => x.is_active).map((x: any) => ({ id: x.id, name: x.name, role: x.role.charAt(0).toUpperCase() + x.role.slice(1), shift: '—', status: 'On shift', sales: 0, rating: 4.5, hours: 0, pay: rs(x.salary_paise) })))
    bump('staff')
  },
  async money({ outletId }) {
    const to = new Date().toISOString().slice(0, 10), from = new Date(Date.now() - 29 * 864e5).toISOString().slice(0, 10)
    const [series, fin, ex] = await Promise.all([api.get(`/api/insights/series?days=30&outlet_id=${outletId}`), api.get(`/api/finance/summary?from=${from}&to=${to}`), api.get('/api/expenses?limit=40')])
    const payroll = M.staff.reduce((a: number, s: any) => a + (s.pay ?? 0), 0) / 30
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
    fill(M.daily as any[], series.daily.map((d: any) => { const dt = new Date(d.day + 'T00:00:00'); const sales = rs(d.sales_paise); return { date: `${dt.getDate()} ${dt.toLocaleString('en', { month: 'short' })}`, day: days[dt.getDay()], sales, orders: d.orders, foodCost: sales ? +((rs(d.cogs_paise) / sales) * 100).toFixed(1) : 0, labour: sales ? +((payroll / sales) * 100).toFixed(1) : 0, online: rs(d.online_paise), aov: d.orders ? Math.round(sales / d.orders) : 0 } }))
    const byHour = new Map<number, any>(series.hourly.map((h: any) => [h.hour, h]))
    fill(M.hourly as any[], Array.from({ length: 15 }, (_, i) => { const h = i + 9, x = byHour.get(h); return { hour: `${h > 12 ? h - 12 : h}${h >= 12 ? 'p' : 'a'}`, dineIn: rs(x?.dine_in), delivery: rs(x?.delivery), takeaway: rs(x?.takeaway), lastWeek: rs(x?.last_week) } }))
    const tot = fin.by_channel.reduce((a: number, c: any) => a + c.revenue_paise, 0) || 1
    const grp = (names: string[]) => fin.by_channel.filter((c: any) => names.includes(c.channel)).reduce((a: number, c: any) => a + c.revenue_paise, 0)
    const mix = [['Dine-in', ['pos', 'qr'], 'rgb(var(--b500))'], ['Swiggy', ['swiggy'], '#FF8A5B'], ['Zomato', ['zomato'], '#E5487F'], ['Own App + Web', ['app', 'website'], '#3E8B3A'], ['Takeaway', ['takeaway'], '#FFC93C'], ['ONDC / Others', ['ondc', 'magicpin'], '#2B8FA6']] as [string, string[], string][]
    fill(M.channelMix as any[], mix.map(([name, ch, color]) => ({ name, value: +((grp(ch) / tot) * 100).toFixed(1), color })).filter((x) => x.value > 0))
    const ptot = fin.by_payment_method.reduce((a: number, p: any) => a + p.amount_paise, 0) || 1
    const pname: Record<string, string> = { upi: 'UPI', card: 'Card', cash: 'Cash', wallet: 'Wallet', online: 'Online' }
    fill(M.paymentMix as any[], fin.by_payment_method.map((p: any) => ({ name: pname[p.method] ?? p.method, value: Math.round((p.amount_paise / ptot) * 100) })))
    fill(M.expenses as any[], ex.data.map((x: any) => ({ id: x.id, head: x.note ?? x.category, cat: x.category, amount: rs(x.amount_paise), by: 'Manager', date: new Date(x.incurred_on).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }), mode: x.paid_via.toUpperCase(), bill: true })))
    bump('money')
  },
  async outlets({ outletId }) {
    const s = await api.get(`/api/insights/series?days=1&outlet_id=${outletId}`)
    fill(M.outlets, s.outlets.map((o: any): M.Outlet => ({ id: o.id, name: o.name, area: o.city ?? '', type: 'Restaurant', status: 'open', sales: rs(o.sales_paise), orders: o.orders, covers: o.covers, rating: o.rating ?? 0, foodCost: o.food_cost_pct ?? 0, manager: '' })))
    bump('outlets')
  },
}

let liveOn = false
export const isLive = () => liveOn
const ORDER = ['menu', 'staff', 'tables', 'tickets', 'online', 'stock', 'customers', 'reservations', 'money', 'outlets']
export async function hydrate(outletId: string) {
  // menu first (other datasets look dishes up by id); the rest in parallel. One failing dataset never blocks the app.
  await loaders.menu({ outletId }).catch((e) => console.warn('live: menu', e))
  await loaders.staff({ outletId }).catch(() => {})
  await Promise.all(ORDER.filter((k) => !['menu', 'staff'].includes(k)).map((k) => loaders[k]({ outletId }).catch((e) => console.warn('live:', k, e))))
  liveOn = true
}

/* ───── real-time: server events → refresh only what changed ───── */
const EVENT_TO_SETS: Record<string, string[]> = {
  'order.created': ['tickets', 'tables', 'online', 'money', 'outlets'], 'order.updated': ['tickets', 'tables', 'online'], 'order.paid': ['tables', 'online', 'money', 'outlets', 'customers'],
  'kot.created': ['tickets', 'tables'], 'kot.updated': ['tickets', 'tables'], 'stock.low': ['stock'], 'menu.availability': ['menu'], 'po.received': ['stock'],
  'delivery.assigned': ['online'], 'delivery.updated': ['online'], 'refund.requested': ['money'],
}
export let lastEvent = 0
export function startLive(outletId: string, onEvent?: (type: string, data: any) => void): () => void {
  const pending = new Set<string>(); let timer: ReturnType<typeof setTimeout> | undefined
  const flush = () => { const keys = [...pending]; pending.clear(); timer = undefined; keys.forEach((k) => loaders[k]?.({ outletId }).catch(() => {})) }
  const stop = subscribe((type, data) => {
    lastEvent = Date.now(); onEvent?.(type, data)
    for (const k of EVENT_TO_SETS[type] ?? []) pending.add(k)
    if (!timer) timer = setTimeout(flush, 350)          // batch bursts into one refresh
  }, outletId)
  const poll = setInterval(() => { ['tickets', 'tables', 'online'].forEach((k) => loaders[k]({ outletId }).catch(() => {})) }, 30_000) // safety net if the stream drops
  return () => { stop(); clearInterval(poll); if (timer) clearTimeout(timer) }
}
export const liveReload = (outletId: string, ...sets: string[]) => Promise.all(sets.map((k) => loaders[k]?.({ outletId })))
