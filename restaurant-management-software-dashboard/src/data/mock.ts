/**
 * Demo dataset. Every screen reads from here so the backend can later replace
 * these exports one by one with API hooks of the same shape.
 */
import { rng, pick, between } from '@/lib/utils'

const r = rng(7)

/* ───────────────────────── Brand / outlets ───────────────────────── */
export const brand = { name: 'Apna Dhaba', short: 'AD', gstin: '19AAKCS4821M1Z3', fssai: '12824999000731' }

export type Outlet = { id: string; name: string; area: string; type: string; status: 'open' | 'closing' | 'closed'; sales: number; orders: number; covers: number; rating: number; foodCost: number; manager: string }
export const outlets: Outlet[] = [
  { id: 'o1', name: 'Park Street', area: 'Kolkata 700016', type: 'Fine dine', status: 'open', sales: 248600, orders: 312, covers: 418, rating: 4.6, foodCost: 29.4, manager: 'Ananya Sen' },
  { id: 'o2', name: 'Salt Lake Sec V', area: 'Kolkata 700091', type: 'Casual + Delivery', status: 'open', sales: 186200, orders: 401, covers: 212, rating: 4.4, foodCost: 31.8, manager: 'Rohit Das' },
  { id: 'o3', name: 'New Town', area: 'Kolkata 700156', type: 'Cloud kitchen', status: 'open', sales: 142900, orders: 356, covers: 0, rating: 4.3, foodCost: 33.1, manager: 'Imran Qureshi' },
  { id: 'o4', name: 'Gariahat', area: 'Kolkata 700019', type: 'QSR + Cafe', status: 'closing', sales: 98400, orders: 288, covers: 164, rating: 4.5, foodCost: 30.2, manager: 'Priya Ghosh' },
  { id: 'ck', name: 'Central Kitchen', area: 'Topsia', type: 'Commissary', status: 'open', sales: 0, orders: 46, covers: 0, rating: 0, foodCost: 0, manager: 'Chef Arjun Mehra' },
]

/* ───────────────────────── Menu ───────────────────────── */
export type Station = 'Tandoor' | 'Curry' | 'Wok' | 'Grill' | 'Cold' | 'Bar' | 'Pastry'
export type MenuItem = {
  id: string; name: string; cat: string; price: number; cost: number; veg: boolean; station: Station
  sold: number; prep: number; rating: number; available: boolean; tags: string[]; online: boolean; hue: number
}
export const categories = ['Starters', 'Tandoor', 'Mains', 'Biryani & Rice', 'Breads', 'Oriental', 'Desserts', 'Beverages', 'Bar']

const M: [string, string, number, number, boolean, Station, number, number, string[]?][] = [
  ['Paneer Tikka Angaar', 'Starters', 349, 92, true, 'Tandoor', 412, 14, ['Bestseller']],
  ['Chilli Garlic Prawns', 'Starters', 549, 214, false, 'Wok', 188, 12, ['Chef special']],
  ['Dahi Ke Kebab', 'Starters', 299, 64, true, 'Grill', 96, 12],
  ['Kolkata Fish Fry', 'Starters', 399, 151, false, 'Grill', 271, 10, ['Signature']],
  ['Crispy Corn Pepper Salt', 'Starters', 259, 48, true, 'Wok', 334, 8],
  ['Mutton Galouti', 'Starters', 499, 196, false, 'Grill', 74, 16],
  ['Tandoori Chicken (Full)', 'Tandoor', 599, 198, false, 'Tandoor', 356, 22, ['Bestseller']],
  ['Murgh Malai Tikka', 'Tandoor', 429, 141, false, 'Tandoor', 298, 16],
  ['Tandoori Pomfret', 'Tandoor', 749, 352, false, 'Tandoor', 41, 20],
  ['Soya Chaap Afghani', 'Tandoor', 329, 71, true, 'Tandoor', 118, 15],
  ['Butter Chicken', 'Mains', 469, 142, false, 'Curry', 624, 12, ['Bestseller']],
  ['Dal Makhani', 'Mains', 329, 58, true, 'Curry', 581, 6, ['Bestseller']],
  ['Kosha Mangsho', 'Mains', 549, 228, false, 'Curry', 302, 10, ['Signature']],
  ['Paneer Lababdar', 'Mains', 389, 104, true, 'Curry', 344, 10],
  ['Chingri Malai Curry', 'Mains', 649, 301, false, 'Curry', 136, 14],
  ['Shorshe Ilish', 'Mains', 899, 462, false, 'Curry', 38, 16, ['Seasonal']],
  ['Mushroom Do Pyaza', 'Mains', 349, 102, true, 'Curry', 62, 10],
  ['Kolkata Mutton Biryani', 'Biryani & Rice', 499, 171, false, 'Curry', 518, 8, ['Bestseller']],
  ['Chicken Dum Biryani', 'Biryani & Rice', 429, 129, false, 'Curry', 446, 8],
  ['Veg Subz Biryani', 'Biryani & Rice', 329, 72, true, 'Curry', 104, 8],
  ['Jeera Rice', 'Biryani & Rice', 199, 28, true, 'Curry', 288, 4],
  ['Butter Naan', 'Breads', 79, 11, true, 'Tandoor', 1240, 4],
  ['Garlic Naan', 'Breads', 99, 14, true, 'Tandoor', 902, 4],
  ['Laccha Paratha', 'Breads', 89, 13, true, 'Tandoor', 410, 5],
  ['Hakka Noodles', 'Oriental', 279, 52, true, 'Wok', 389, 7],
  ['Chilli Chicken Gravy', 'Oriental', 369, 118, false, 'Wok', 455, 9],
  ['Schezwan Fried Rice', 'Oriental', 289, 61, true, 'Wok', 301, 7],
  ['Dim Sum Basket (6)', 'Oriental', 399, 133, false, 'Wok', 57, 12],
  ['Mishti Doi', 'Desserts', 129, 24, true, 'Pastry', 512, 2, ['Signature']],
  ['Nolen Gur Ice Cream', 'Desserts', 179, 41, true, 'Pastry', 198, 2, ['Seasonal']],
  ['Gulab Jamun (2)', 'Desserts', 149, 22, true, 'Pastry', 336, 2],
  ['Belgian Chocolate Brownie', 'Desserts', 249, 81, true, 'Pastry', 92, 5],
  ['Masala Chaas', 'Beverages', 99, 12, true, 'Cold', 466, 2],
  ['Fresh Lime Soda', 'Beverages', 119, 14, true, 'Cold', 612, 2],
  ['Mango Lassi', 'Beverages', 159, 34, true, 'Cold', 288, 3],
  ['Cold Brew Tonic', 'Beverages', 219, 46, true, 'Cold', 71, 3],
  ['Gondhoraj Mojito', 'Bar', 349, 62, true, 'Bar', 244, 4, ['Signature']],
  ['Old Fashioned', 'Bar', 649, 188, true, 'Bar', 86, 4],
  ['Kingfisher Ultra (650ml)', 'Bar', 399, 192, true, 'Bar', 318, 1],
  ['House Red (Glass)', 'Bar', 549, 214, true, 'Bar', 52, 1],
]
export const menu: MenuItem[] = M.map(([name, cat, price, cost, veg, station, sold, prep, tags], i) => ({
  id: `m${i + 1}`, name, cat, price, cost, veg, station, sold, prep,
  rating: +(3.9 + r() * 1).toFixed(1), available: i !== 15 && i !== 27, tags: tags ?? [], online: cat !== 'Bar', hue: between(r, 0, 360),
}))
export const menuById = Object.fromEntries(menu.map((m) => [m.id, m]))

export const modifiers = [
  { group: 'Spice level', type: 'Single', required: true, options: ['Mild', 'Medium', 'Hot', 'Kolkata hot'] },
  { group: 'Add-ons', type: 'Multi', required: false, options: ['Extra butter +₹30', 'Extra cheese +₹45', 'Extra gravy +₹60'] },
  { group: 'Portion', type: 'Single', required: true, options: ['Half', 'Full'] },
  { group: 'Bread choice', type: 'Single', required: false, options: ['Tandoori roti', 'Butter naan', 'Laccha paratha'] },
]

/* ───────────────────────── Floor & tables ───────────────────────── */
export type TableStatus = 'free' | 'seated' | 'ordered' | 'mains' | 'dessert' | 'bill' | 'paid' | 'reserved' | 'dirty'
export type Table = { id: string; name: string; section: string; seats: number; shape: 'round' | 'square' | 'rect' | 'booth'; x: number; y: number; w: number; h: number; status: TableStatus; guests: number; since: number; server: string; amount: number; course?: string }
const servers = ['Rahul', 'Sneha', 'Arif', 'Moumita', 'Vikram', 'Tanya']
const sts: TableStatus[] = ['free', 'seated', 'ordered', 'mains', 'dessert', 'bill', 'reserved', 'dirty', 'mains', 'ordered']
function mkTables(section: string, prefix: string, layout: [number, number, number, number, number, Table['shape']][]): Table[] {
  return layout.map(([x, y, w, h, seats, shape], i) => {
    const status = pick(r, sts)
    const busy = !['free', 'reserved', 'dirty'].includes(status)
    return {
      id: `${prefix}${i + 1}`, name: `${prefix}${i + 1}`, section, seats, shape, x, y, w, h, status,
      guests: busy ? between(r, 1, seats) : 0, since: busy ? between(r, 4, 95) : 0,
      server: pick(r, servers), amount: busy ? between(r, 600, 6400) : 0,
    }
  })
}
export const tables: Table[] = [
  ...mkTables('Main Hall', 'T', [
    [40, 40, 90, 90, 4, 'square'], [170, 40, 90, 90, 4, 'square'], [300, 40, 90, 90, 4, 'square'], [430, 40, 90, 90, 4, 'square'],
    [40, 180, 90, 90, 2, 'square'], [170, 180, 150, 90, 6, 'rect'], [360, 170, 110, 110, 6, 'round'], [510, 180, 90, 90, 2, 'square'],
    [40, 320, 90, 90, 4, 'square'], [170, 320, 90, 90, 4, 'square'], [300, 320, 200, 90, 8, 'rect'], [540, 320, 90, 90, 4, 'round'],
  ]),
  ...mkTables('Terrace', 'R', [
    [40, 40, 100, 100, 4, 'round'], [190, 40, 100, 100, 4, 'round'], [340, 40, 100, 100, 4, 'round'],
    [40, 190, 100, 100, 4, 'round'], [190, 190, 100, 100, 2, 'round'], [340, 190, 180, 100, 8, 'rect'],
  ]),
  ...mkTables('Private Dining', 'P', [[60, 60, 320, 120, 12, 'rect'], [60, 240, 160, 100, 6, 'rect']]),
  ...mkTables('Bar', 'B', [[40, 40, 80, 80, 2, 'round'], [150, 40, 80, 80, 2, 'round'], [260, 40, 80, 80, 2, 'round'], [40, 160, 200, 80, 4, 'booth'], [280, 160, 200, 80, 4, 'booth']]),
]
export const sections = ['Main Hall', 'Terrace', 'Private Dining', 'Bar']

/* ───────────────────────── KOT tickets ───────────────────────── */
export type Channel = 'Dine-in' | 'Takeaway' | 'Swiggy' | 'Zomato' | 'Own App' | 'Website' | 'ONDC' | 'Magicpin'
export type TicketItem = { id: string; qty: number; note?: string; done?: boolean; course: 'Starter' | 'Main' | 'Dessert' | 'Drink' }
export type Ticket = { id: string; no: number; channel: Channel; table?: string; guests?: number; server: string; age: number; status: 'new' | 'cooking' | 'ready' | 'served'; items: TicketItem[]; priority?: boolean; allergy?: string }
const courseFor = (cat: string): TicketItem['course'] =>
  cat === 'Desserts' ? 'Dessert' : cat === 'Beverages' || cat === 'Bar' ? 'Drink' : cat === 'Starters' || cat === 'Tandoor' ? 'Starter' : 'Main'
const notes = ['No onion', 'Less spicy', 'Extra crispy', 'Jain', 'Sauce on side', 'Well done', 'Kids portion']
const chs: Channel[] = ['Dine-in', 'Dine-in', 'Dine-in', 'Swiggy', 'Zomato', 'Own App', 'Takeaway', 'Website']
export const tickets: Ticket[] = Array.from({ length: 16 }, (_, i) => {
  const channel = pick(r, chs)
  const n = between(r, 2, 5)
  const items: TicketItem[] = Array.from({ length: n }, () => {
    const m = pick(r, menu.filter((x) => x.cat !== 'Bar'))
    return { id: m.id, qty: between(r, 1, 3), note: r() > 0.72 ? pick(r, notes) : undefined, course: courseFor(m.cat), done: r() > 0.7 }
  })
  const age = between(r, 1, 26)
  return {
    id: `k${i}`, no: 2041 + i, channel, table: channel === 'Dine-in' ? pick(r, tables.filter((t) => t.section !== 'Bar')).name : undefined,
    guests: channel === 'Dine-in' ? between(r, 2, 6) : undefined, server: pick(r, servers), age,
    status: age > 18 ? 'ready' : age > 6 ? 'cooking' : 'new', items, priority: r() > 0.85, allergy: r() > 0.88 ? 'Peanut allergy' : undefined,
  }
})

/* ───────────────────────── Online orders ───────────────────────── */
export type OnlineOrder = { id: string; channel: Channel; customer: string; items: number; amount: number; status: 'new' | 'accepted' | 'preparing' | 'ready' | 'picked' | 'delivered' | 'cancelled'; placed: string; eta: number; rider?: string; payment: 'Prepaid' | 'COD'; area: string; distance: number }
const names = ['Aarav Mukherjee', 'Riya Chatterjee', 'Soham Banerjee', 'Ishita Roy', 'Kabir Malhotra', 'Neha Agarwal', 'Arjun Bose', 'Tanvi Saha', 'Debjit Paul', 'Megha Kapoor', 'Sayan Dutta', 'Pooja Jain', 'Anirban Sarkar', 'Zoya Khan', 'Rajat Sinha', 'Ritika Ganguly', 'Vivek Iyer', 'Shreya Basu', 'Nikhil Verma', 'Aditi Bhattacharya']
const areas = ['Park Circus', 'Ballygunge', 'Salt Lake', 'New Town', 'Behala', 'Lake Town', 'Tollygunge', 'Esplanade', 'Rajarhat', 'Garia']
const riders = ['Suman K.', 'Bapi M.', 'Raju S.', 'Aftab A.', 'Gopal D.', 'Liton B.']
const och: Channel[] = ['Swiggy', 'Zomato', 'Zomato', 'Swiggy', 'Own App', 'Own App', 'Website', 'ONDC', 'Magicpin']
const ost: OnlineOrder['status'][] = ['new', 'new', 'accepted', 'preparing', 'preparing', 'ready', 'picked', 'delivered', 'delivered', 'delivered', 'cancelled']
export const onlineOrders: OnlineOrder[] = Array.from({ length: 28 }, (_, i) => {
  const status = pick(r, ost)
  return {
    id: `${['SW', 'ZM', 'SR'][i % 3]}${between(r, 100000, 999999)}`, channel: pick(r, och), customer: pick(r, names), items: between(r, 1, 6),
    amount: between(r, 280, 2400), status, placed: `${between(r, 12, 21)}:${String(between(r, 0, 59)).padStart(2, '0')}`,
    eta: between(r, 8, 42), rider: ['picked', 'ready', 'delivered'].includes(status) ? pick(r, riders) : undefined,
    payment: r() > 0.22 ? 'Prepaid' : 'COD', area: pick(r, areas), distance: +(1 + r() * 7).toFixed(1),
  }
})

/* ───────────────────────── Sales series ───────────────────────── */
export const hourly = Array.from({ length: 15 }, (_, i) => {
  const h = i + 9
  const lunch = Math.exp(-((h - 13.5) ** 2) / 3)
  const dinner = Math.exp(-((h - 20.5) ** 2) / 3.2) * 1.35
  const base = (lunch + dinner) * 42000 + 2500
  return {
    hour: `${h > 12 ? h - 12 : h}${h >= 12 ? 'p' : 'a'}`,
    dineIn: Math.round(base * (0.55 + r() * 0.08)), delivery: Math.round(base * (0.3 + r() * 0.06)), takeaway: Math.round(base * (0.1 + r() * 0.04)),
    lastWeek: Math.round(base * (0.86 + r() * 0.12)),
  }
})
const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
export const daily = Array.from({ length: 30 }, (_, i) => {
  const d = new Date(2026, 10, 10 + i)
  const wk = d.getDay()
  const mult = wk === 5 || wk === 6 ? 1.38 : wk === 0 ? 1.28 : 1
  const sales = Math.round((470000 + i * 2600 + r() * 60000) * mult)
  return {
    date: `${d.getDate()} ${d.toLocaleString('en', { month: 'short' })}`, day: days[(wk + 6) % 7], sales,
    orders: Math.round(sales / (620 + r() * 80)), foodCost: +(29 + r() * 4).toFixed(1), labour: +(17 + r() * 3).toFixed(1),
    online: Math.round(sales * (0.34 + r() * 0.06)), aov: Math.round(560 + r() * 140),
  }
})
export const channelMix = [
  { name: 'Dine-in', value: 46.2, color: 'rgb(var(--b500))' },
  { name: 'Swiggy', value: 17.8, color: '#FF8A5B' },
  { name: 'Zomato', value: 16.4, color: '#E5487F' },
  { name: 'Own App + Web', value: 11.9, color: '#3E8B3A' },
  { name: 'Takeaway', value: 5.3, color: '#FFC93C' },
  { name: 'ONDC / Others', value: 2.4, color: '#2B8FA6' },
]
export const paymentMix = [
  { name: 'UPI', value: 52 }, { name: 'Card', value: 24 }, { name: 'Cash', value: 14 }, { name: 'Wallet', value: 6 }, { name: 'Split', value: 4 },
]

/* ───────────────────────── Inventory ───────────────────────── */
export type Ingredient = { id: string; name: string; cat: string; unit: string; stock: number; par: number; reorder: number; cost: number; supplier: string; expiryDays: number; usage: number; location: string }
const I: [string, string, string, number, number, number, string][] = [
  ['Chicken (curry cut)', 'Meat & Poultry', 'kg', 18.4, 40, 290, 'Arambagh Fresh'], ['Chicken (boneless)', 'Meat & Poultry', 'kg', 9.2, 25, 360, 'Arambagh Fresh'],
  ['Mutton (bone-in)', 'Meat & Poultry', 'kg', 6.1, 20, 780, 'Rehmania Meats'], ['Prawns (tiger, 21/25)', 'Seafood', 'kg', 4.8, 8, 920, 'Bay Seafoods'],
  ['Bhetki fillet', 'Seafood', 'kg', 3.2, 10, 840, 'Bay Seafoods'], ['Hilsa (ilish)', 'Seafood', 'kg', 0.8, 6, 1650, 'Bay Seafoods'],
  ['Paneer', 'Dairy', 'kg', 11.5, 15, 380, 'Amul Dist.'], ['Butter (white)', 'Dairy', 'kg', 7.2, 12, 520, 'Amul Dist.'],
  ['Fresh cream', 'Dairy', 'L', 4.1, 10, 260, 'Amul Dist.'], ['Curd', 'Dairy', 'kg', 16, 20, 90, 'Mother Dairy'],
  ['Basmati rice (1121)', 'Dry Goods', 'kg', 84, 100, 118, 'Burrabazar Traders'], ['Atta / Maida', 'Dry Goods', 'kg', 62, 80, 42, 'Burrabazar Traders'],
  ['Black urad dal', 'Dry Goods', 'kg', 21, 25, 132, 'Burrabazar Traders'], ['Mustard oil', 'Oils', 'L', 32, 40, 168, 'Fortune Wholesale'],
  ['Refined oil', 'Oils', 'L', 48, 60, 142, 'Fortune Wholesale'], ['Ghee', 'Oils', 'kg', 5.5, 10, 640, 'Amul Dist.'],
  ['Onion', 'Vegetables', 'kg', 46, 60, 34, 'Koley Market'], ['Tomato', 'Vegetables', 'kg', 22, 40, 28, 'Koley Market'],
  ['Capsicum', 'Vegetables', 'kg', 6, 12, 62, 'Koley Market'], ['Gondhoraj lebu', 'Vegetables', 'pc', 38, 80, 9, 'Koley Market'],
  ['Ginger-garlic paste', 'Prep (in-house)', 'kg', 8.6, 10, 140, 'Central Kitchen'], ['Makhani gravy base', 'Prep (in-house)', 'L', 14, 20, 186, 'Central Kitchen'],
  ['Biryani masala', 'Spices', 'kg', 1.2, 3, 980, 'MDH / Local'], ['Kashmiri chilli', 'Spices', 'kg', 2.4, 4, 520, 'MDH / Local'],
  ['Saffron', 'Spices', 'g', 14, 25, 320, 'MDH / Local'], ['Nolen gur', 'Seasonal', 'kg', 3.1, 8, 360, 'Joynagar Co-op'],
  ['Kingfisher Ultra 650', 'Bar', 'btl', 96, 144, 156, 'UB Distributors'], ['Bourbon (750)', 'Bar', 'btl', 3, 6, 3200, 'UB Distributors'],
  ['Takeaway box (750ml)', 'Packaging', 'pc', 420, 1000, 6.4, 'EcoPack'], ['Kraft bag (L)', 'Packaging', 'pc', 180, 600, 8.2, 'EcoPack'],
]
export const ingredients: Ingredient[] = I.map(([name, cat, unit, stock, par, cost, supplier], i) => ({
  id: `i${i + 1}`, name, cat, unit, stock, par, reorder: +(par * 0.35).toFixed(1), cost, supplier,
  expiryDays: cat === 'Seafood' || cat === 'Meat & Poultry' ? between(r, 1, 3) : cat === 'Dairy' ? between(r, 2, 6) : between(r, 10, 120),
  usage: +(par * (0.08 + r() * 0.12)).toFixed(1), location: pick(r, ['Walk-in chiller', 'Deep freezer', 'Dry store', 'Bar store', 'Line fridge']),
}))

export const recipes: Record<string, { ing: string; qty: number; unit: string }[]> = {
  m11: [{ ing: 'Chicken (boneless)', qty: 0.22, unit: 'kg' }, { ing: 'Makhani gravy base', qty: 0.18, unit: 'L' }, { ing: 'Butter (white)', qty: 0.03, unit: 'kg' }, { ing: 'Fresh cream', qty: 0.03, unit: 'L' }, { ing: 'Kashmiri chilli', qty: 0.004, unit: 'kg' }],
  m12: [{ ing: 'Black urad dal', qty: 0.09, unit: 'kg' }, { ing: 'Butter (white)', qty: 0.025, unit: 'kg' }, { ing: 'Fresh cream', qty: 0.02, unit: 'L' }, { ing: 'Tomato', qty: 0.06, unit: 'kg' }, { ing: 'Ginger-garlic paste', qty: 0.01, unit: 'kg' }],
  m18: [{ ing: 'Mutton (bone-in)', qty: 0.16, unit: 'kg' }, { ing: 'Basmati rice (1121)', qty: 0.16, unit: 'kg' }, { ing: 'Ghee', qty: 0.02, unit: 'kg' }, { ing: 'Biryani masala', qty: 0.006, unit: 'kg' }, { ing: 'Saffron', qty: 0.15, unit: 'g' }, { ing: 'Curd', qty: 0.04, unit: 'kg' }],
  m1: [{ ing: 'Paneer', qty: 0.18, unit: 'kg' }, { ing: 'Curd', qty: 0.05, unit: 'kg' }, { ing: 'Capsicum', qty: 0.04, unit: 'kg' }, { ing: 'Onion', qty: 0.04, unit: 'kg' }, { ing: 'Kashmiri chilli', qty: 0.005, unit: 'kg' }],
}

export type Supplier = { id: string; name: string; cat: string; rating: number; onTime: number; outstanding: number; lastPO: string; leadDays: number; phone: string }
export const suppliers: Supplier[] = [
  { id: 's1', name: 'Arambagh Fresh', cat: 'Poultry', rating: 4.6, onTime: 96, outstanding: 48200, lastPO: '08 Dec', leadDays: 1, phone: '+91 98300 11223' },
  { id: 's2', name: 'Bay Seafoods', cat: 'Seafood', rating: 4.2, onTime: 88, outstanding: 72600, lastPO: '07 Dec', leadDays: 1, phone: '+91 98311 45612' },
  { id: 's3', name: 'Rehmania Meats', cat: 'Mutton', rating: 4.4, onTime: 91, outstanding: 31800, lastPO: '08 Dec', leadDays: 1, phone: '+91 90070 88231' },
  { id: 's4', name: 'Amul Dist.', cat: 'Dairy', rating: 4.8, onTime: 99, outstanding: 22400, lastPO: '09 Dec', leadDays: 1, phone: '+91 98740 66120' },
  { id: 's5', name: 'Burrabazar Traders', cat: 'Dry goods', rating: 4.3, onTime: 92, outstanding: 64100, lastPO: '02 Dec', leadDays: 3, phone: '+91 98301 77801' },
  { id: 's6', name: 'Koley Market', cat: 'Vegetables', rating: 4.0, onTime: 84, outstanding: 9800, lastPO: '09 Dec', leadDays: 0, phone: '+91 97481 22990' },
  { id: 's7', name: 'Fortune Wholesale', cat: 'Oils', rating: 4.5, onTime: 95, outstanding: 18600, lastPO: '29 Nov', leadDays: 2, phone: '+91 98364 50017' },
  { id: 's8', name: 'UB Distributors', cat: 'Bar', rating: 4.1, onTime: 89, outstanding: 116000, lastPO: '05 Dec', leadDays: 4, phone: '+91 98310 33445' },
  { id: 's9', name: 'EcoPack', cat: 'Packaging', rating: 4.7, onTime: 97, outstanding: 0, lastPO: '01 Dec', leadDays: 5, phone: '+91 80170 12938' },
]

export const purchaseOrders = [
  { id: 'PO-24118', supplier: 'Bay Seafoods', items: 4, amount: 38400, status: 'Awaiting GRN', date: '09 Dec', due: 'Today', outlet: 'Park Street' },
  { id: 'PO-24117', supplier: 'Arambagh Fresh', items: 3, amount: 21600, status: 'Received', date: '09 Dec', due: 'Today', outlet: 'Salt Lake Sec V' },
  { id: 'PO-24116', supplier: 'Amul Dist.', items: 6, amount: 18950, status: 'Received', date: '09 Dec', due: 'Today', outlet: 'Park Street' },
  { id: 'PO-24115', supplier: 'Burrabazar Traders', items: 11, amount: 64200, status: 'Partially received', date: '08 Dec', due: '10 Dec', outlet: 'Central Kitchen' },
  { id: 'PO-24114', supplier: 'UB Distributors', items: 5, amount: 92800, status: 'Approved', date: '08 Dec', due: '12 Dec', outlet: 'Park Street' },
  { id: 'PO-24113', supplier: 'EcoPack', items: 3, amount: 24600, status: 'Pending approval', date: '08 Dec', due: '13 Dec', outlet: 'New Town' },
  { id: 'PO-24112', supplier: 'Koley Market', items: 14, amount: 12840, status: 'Received', date: '08 Dec', due: '08 Dec', outlet: 'Central Kitchen' },
  { id: 'PO-24111', supplier: 'Rehmania Meats', items: 2, amount: 31200, status: 'Cancelled', date: '07 Dec', due: '08 Dec', outlet: 'Gariahat' },
]

export const wastage = [
  { id: 'w1', item: 'Makhani gravy base', qty: '2.5 L', value: 465, reason: 'Over-production', by: 'Chef Sourav', time: '22:40', station: 'Curry' },
  { id: 'w2', item: 'Prawns (tiger)', qty: '0.6 kg', value: 552, reason: 'Spoilage', by: 'Chef Arjun', time: '15:10', station: 'Wok' },
  { id: 'w3', item: 'Butter Naan', qty: '14 pc', value: 154, reason: 'Order cancelled', by: 'Tandoor - Bablu', time: '21:15', station: 'Tandoor' },
  { id: 'w4', item: 'Mishti Doi', qty: '6 cups', value: 144, reason: 'Expired', by: 'Pastry - Rina', time: '11:00', station: 'Pastry' },
  { id: 'w5', item: 'Tandoori Chicken', qty: '1 full', value: 198, reason: 'Returned by guest', by: 'Captain Rahul', time: '20:32', station: 'Tandoor' },
  { id: 'w6', item: 'Tomato', qty: '3 kg', value: 84, reason: 'Spoilage', by: 'Store - Kalu', time: '10:05', station: 'Store' },
  { id: 'w7', item: 'Fresh lime soda', qty: '3 glass', value: 42, reason: 'Wrong order', by: 'Bar - Joseph', time: '19:48', station: 'Bar' },
]

/* ───────────────────────── Customers / CRM ───────────────────────── */
export type Customer = { id: string; name: string; phone: string; visits: number; ltv: number; aov: number; last: string; segment: 'Champion' | 'Loyal' | 'Promising' | 'At risk' | 'New' | 'Hibernating'; points: number; birthday: string; fav: string; channel: string; tags: string[] }
const segs: Customer['segment'][] = ['Champion', 'Loyal', 'Loyal', 'Promising', 'At risk', 'New', 'New', 'Hibernating']
export const customers: Customer[] = names.concat(['Kunal Shah', 'Sanya Mitra', 'Rohan Pal', 'Payel Dey', 'Manish Gupta', 'Ankita Lahiri', 'Farhan Ali', 'Trisha Nag']).map((name, i) => {
  const visits = between(r, 1, 48)
  const aov = between(r, 520, 2100)
  return {
    id: `c${i + 1}`, name, phone: `+91 9${between(r, 100000000, 999999999)}`.replace(/(\d{5})(\d{5})$/, '$1 $2'), visits, aov, ltv: visits * aov,
    last: `${between(r, 1, 90)}d ago`, segment: pick(r, segs), points: between(r, 0, 4200),
    birthday: `${between(r, 1, 28)} ${pick(r, ['Jan', 'Mar', 'Apr', 'Jun', 'Aug', 'Oct', 'Dec'])}`,
    fav: pick(r, menu).name, channel: pick(r, ['Dine-in', 'Own App', 'Swiggy', 'Zomato', 'Website']), tags: r() > 0.6 ? ['VIP'] : r() > 0.5 ? ['Corporate'] : [],
  }
})

/* ───────────────────────── Reservations ───────────────────────── */
export type Reservation = { id: string; name: string; phone: string; time: string; pax: number; table?: string; source: string; status: 'confirmed' | 'arrived' | 'seated' | 'waitlist' | 'no-show' | 'cancelled'; note?: string; occasion?: string }
export const reservations: Reservation[] = [
  ['19:00', 4, 'T3', 'Phone', 'seated', 'Anniversary'], ['19:15', 2, 'R2', 'Zomato Dining', 'arrived'], ['19:30', 6, 'T6', 'Website', 'confirmed', 'Birthday — cake at 9'],
  ['19:30', 2, undefined, 'Walk-in', 'waitlist'], ['19:45', 8, 'P2', 'EazyDiner', 'confirmed', 'Corporate dinner'], ['20:00', 4, 'T9', 'Own App', 'confirmed'],
  ['20:00', 3, undefined, 'Walk-in', 'waitlist'], ['20:15', 12, 'P1', 'Phone', 'confirmed', 'Pre-set menu, Jain x2'], ['20:30', 2, 'B4', 'District', 'confirmed'],
  ['20:30', 5, 'T11', 'Website', 'confirmed', 'High chair'], ['20:45', 4, 'R6', 'Zomato Dining', 'confirmed'], ['21:00', 2, 'T5', 'Instagram', 'confirmed'],
  ['18:30', 4, 'T1', 'Phone', 'no-show'], ['21:15', 6, undefined, 'Own App', 'cancelled'],
].map(([time, pax, table, source, status, occasion], i) => ({
  id: `rv${i}`, name: names[(i * 3) % names.length], phone: `+91 98${between(r, 10000000, 99999999)}`, time: time as string, pax: pax as number,
  table: table as string | undefined, source: source as string, status: status as Reservation['status'], occasion: occasion as string | undefined,
}))

/* ───────────────────────── Staff ───────────────────────── */
export const staff = [
  { id: 'e1', name: 'Ananya Sen', role: 'Outlet Manager', shift: '11:00–23:00', status: 'On shift', sales: 0, rating: 4.9, hours: 52, pay: 62000 },
  { id: 'e2', name: 'Chef Arjun Mehra', role: 'Executive Chef', shift: '10:00–22:00', status: 'On shift', sales: 0, rating: 4.8, hours: 54, pay: 95000 },
  { id: 'e3', name: 'Rahul Dey', role: 'Captain', shift: '16:00–00:00', status: 'On shift', sales: 48200, rating: 4.7, hours: 46, pay: 26000 },
  { id: 'e4', name: 'Sneha Paul', role: 'Captain', shift: '16:00–00:00', status: 'On break', sales: 41800, rating: 4.8, hours: 44, pay: 26000 },
  { id: 'e5', name: 'Arif Hossain', role: 'Steward', shift: '12:00–20:00', status: 'On shift', sales: 22600, rating: 4.4, hours: 48, pay: 18000 },
  { id: 'e6', name: 'Moumita Kar', role: 'Steward', shift: '18:00–02:00', status: 'On shift', sales: 26100, rating: 4.6, hours: 42, pay: 18000 },
  { id: 'e7', name: 'Sourav Bag', role: 'Sous Chef — Curry', shift: '11:00–23:00', status: 'On shift', sales: 0, rating: 4.5, hours: 55, pay: 42000 },
  { id: 'e8', name: 'Bablu Sheikh', role: 'Tandoor Chef', shift: '12:00–00:00', status: 'On shift', sales: 0, rating: 4.6, hours: 56, pay: 32000 },
  { id: 'e9', name: 'Rina Biswas', role: 'Pastry Chef', shift: '09:00–17:00', status: 'Off', sales: 0, rating: 4.7, hours: 40, pay: 30000 },
  { id: 'e10', name: 'Joseph Lepcha', role: 'Bartender', shift: '17:00–01:00', status: 'On shift', sales: 31400, rating: 4.6, hours: 44, pay: 28000 },
  { id: 'e11', name: 'Vikram Rao', role: 'Cashier', shift: '12:00–00:00', status: 'On shift', sales: 0, rating: 4.3, hours: 50, pay: 22000 },
  { id: 'e12', name: 'Tanya D’Souza', role: 'Host', shift: '18:00–23:30', status: 'Late (12m)', sales: 0, rating: 4.5, hours: 30, pay: 20000 },
]

/* ───────────────────────── Offers ───────────────────────── */
export const offers = [
  { id: 'of1', code: 'WINTER25', title: '25% off up to ₹150', type: 'Percentage', channels: ['Own App', 'Website'], used: 842, limit: 2000, revenue: 512400, status: 'Live', ends: '31 Dec', roi: 6.2 },
  { id: 'of2', code: 'FIRSTBITE', title: 'Flat ₹125 off first order', type: 'First-time', channels: ['Own App'], used: 391, limit: 0, revenue: 214800, status: 'Live', ends: 'Always', roi: 4.4 },
  { id: 'of3', code: 'BIRYANI2', title: 'Buy 1 Get 1 on Biryani (Tue)', type: 'BOGO', channels: ['Dine-in', 'Own App'], used: 268, limit: 0, revenue: 189300, status: 'Scheduled', ends: 'Every Tue', roi: 3.1 },
  { id: 'of4', code: 'HAPPYHR', title: 'Happy hours 5–8pm: 1+1 drinks', type: 'Time-based', channels: ['Dine-in'], used: 1204, limit: 0, revenue: 402200, status: 'Live', ends: 'Daily', roi: 5.8 },
  { id: 'of5', code: 'CART999', title: 'Free Mishti Doi above ₹999', type: 'Cart milestone', channels: ['Own App', 'Website'], used: 655, limit: 0, revenue: 708100, status: 'Live', ends: '15 Jan', roi: 8.9 },
  { id: 'of6', code: 'HDFC15', title: '15% off with HDFC cards', type: 'Payment offer', channels: ['All'], used: 120, limit: 500, revenue: 98400, status: 'Live', ends: '20 Dec', roi: 3.7 },
  { id: 'of7', code: 'COMEBACK', title: '₹200 off for lapsed guests', type: 'Win-back', channels: ['WhatsApp'], used: 78, limit: 300, revenue: 64200, status: 'Paused', ends: '31 Dec', roi: 2.6 },
  { id: 'of8', code: 'PUJO24', title: 'Durga Pujo combo', type: 'Combo', channels: ['All'], used: 1810, limit: 0, revenue: 1204000, status: 'Ended', ends: '13 Oct', roi: 9.4 },
]

/* ───────────────────────── Reviews ───────────────────────── */
export const reviews = [
  { id: 'rv1', name: 'Shreya B.', source: 'Google', rating: 5, text: 'Kosha mangsho tasted exactly like home. Service was quick even on a packed Saturday.', when: '2h', replied: false, sentiment: 'positive' },
  { id: 'rv2', name: 'Vivek I.', source: 'Zomato', rating: 2, text: 'Biryani arrived lukewarm and the raita was missing. Packaging was good though.', when: '4h', replied: false, sentiment: 'negative' },
  { id: 'rv3', name: 'Kabir M.', source: 'Own App', rating: 4, text: 'Love the app checkout. Wish there were more veg combos.', when: '6h', replied: true, sentiment: 'positive' },
  { id: 'rv4', name: 'Neha A.', source: 'Swiggy', rating: 3, text: 'Butter chicken good, naan was a bit chewy by the time it reached.', when: '9h', replied: false, sentiment: 'neutral' },
  { id: 'rv5', name: 'Arjun B.', source: 'Google', rating: 5, text: 'Gondhoraj mojito is unreal. Ask for Joseph at the bar.', when: '1d', replied: true, sentiment: 'positive' },
]

/* ───────────────────────── Notifications / activity ───────────────────────── */
export const alerts = [
  { id: 'a1', tone: 'hot', title: 'Hilsa below reorder level', body: '0.8 kg left · 6 dishes will auto-86 at 0.3 kg', time: '2m', to: '/inventory' },
  { id: 'a2', tone: 'hot', title: 'KOT #2049 waiting 24 min', body: 'Table T7 · Kosha Mangsho ×2 — curry station', time: '3m', to: '/kitchen' },
  { id: 'a3', tone: 'warn', title: 'Zomato payout mismatch', body: '₹3,412 short vs POS on 06 Dec settlement', time: '18m', to: '/finance/reconciliation' },
  { id: 'a4', tone: 'warn', title: '2-star review on Zomato', body: '“Biryani arrived lukewarm…” — reply within 24h', time: '4h', to: '/crm/reviews' },
  { id: 'a5', tone: 'ok', title: 'PO-24117 received', body: 'Arambagh Fresh · 3 items · GRN auto-posted', time: '1h', to: '/inventory/purchase' },
  { id: 'a6', tone: 'info', title: 'Large booking at 20:15', body: '12 pax · Private Dining P1 · pre-set menu', time: '2h', to: '/reservations' },
]
export const activity = [
  { who: 'Vikram (Cashier)', what: 'applied 10% manager discount on Bill #8812', when: '21:42', risk: true },
  { who: 'Rahul (Captain)', what: 'moved T4 → T8 and merged with T9', when: '21:36' },
  { who: 'Ananya (Manager)', what: 'marked Shorshe Ilish as out of stock (86) on all channels', when: '21:20' },
  { who: 'System', what: 'auto-synced menu price change to Swiggy, Zomato, Own App', when: '21:05' },
  { who: 'Sneha (Captain)', what: 'voided Butter Naan ×2 on KOT #2046 — reason: guest changed mind', when: '20:58', risk: true },
  { who: 'Chef Arjun', what: 'logged wastage: Makhani gravy base 2.5L', when: '20:40' },
]

/* ───────────────────────── Finance ───────────────────────── */
export const pnl = [
  { line: 'Gross sales', mtd: 4812400, last: 4430200, budget: 4700000 },
  { line: 'Discounts & comps', mtd: -286100, last: -251900, budget: -240000 },
  { line: 'Net sales', mtd: 4526300, last: 4178300, budget: 4460000, bold: true },
  { line: 'Food & beverage cost', mtd: -1371400, last: -1316200, budget: -1338000 },
  { line: 'Gross profit', mtd: 3154900, last: 2862100, budget: 3122000, bold: true },
  { line: 'Staff cost', mtd: -812000, last: -798400, budget: -820000 },
  { line: 'Rent & utilities', mtd: -486000, last: -472100, budget: -480000 },
  { line: 'Aggregator commission', mtd: -402600, last: -371800, budget: -390000 },
  { line: 'Marketing', mtd: -124000, last: -96200, budget: -120000 },
  { line: 'Other opex', mtd: -98200, last: -104300, budget: -100000 },
  { line: 'EBITDA', mtd: 1232100, last: 1019300, budget: 1212000, bold: true },
]
export const reconciliation = [
  { platform: 'Swiggy', period: '30 Nov – 06 Dec', orders: 612, gross: 384200, commission: 84524, gst: 15214, ads: 8200, expected: 276262, received: 276262, status: 'Matched' },
  { platform: 'Zomato', period: '30 Nov – 06 Dec', orders: 571, gross: 352900, commission: 77638, gst: 13974, ads: 12400, expected: 248888, received: 245476, status: 'Mismatch' },
  { platform: 'Magicpin', period: '30 Nov – 06 Dec', orders: 64, gross: 38400, commission: 5760, gst: 1037, ads: 0, expected: 31603, received: 31603, status: 'Matched' },
  { platform: 'ONDC', period: '30 Nov – 06 Dec', orders: 88, gross: 49200, commission: 1476, gst: 266, ads: 0, expected: 47458, received: 0, status: 'Pending' },
  { platform: 'Own App (Razorpay)', period: '30 Nov – 06 Dec', orders: 702, gross: 451800, commission: 9036, gst: 1626, ads: 0, expected: 441138, received: 441138, status: 'Matched' },
]
export const expenses = [
  { id: 'x1', head: 'Gas cylinders (19kg ×6)', cat: 'Utilities', amount: 11400, by: 'Ananya', date: '09 Dec', mode: 'UPI', bill: true },
  { id: 'x2', head: 'Pest control (monthly)', cat: 'Maintenance', amount: 4200, by: 'Ananya', date: '08 Dec', mode: 'Bank', bill: true },
  { id: 'x3', head: 'Staff meal groceries', cat: 'Staff welfare', amount: 2860, by: 'Rohit', date: '08 Dec', mode: 'Cash', bill: false },
  { id: 'x4', head: 'Instagram ads — Winter menu', cat: 'Marketing', amount: 15000, by: 'HQ', date: '07 Dec', mode: 'Card', bill: true },
  { id: 'x5', head: 'Exhaust hood repair', cat: 'Maintenance', amount: 6800, by: 'Imran', date: '06 Dec', mode: 'UPI', bill: true },
  { id: 'x6', head: 'Electricity — Nov', cat: 'Utilities', amount: 68200, by: 'HQ', date: '05 Dec', mode: 'Bank', bill: true },
]
