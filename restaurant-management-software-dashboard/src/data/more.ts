/* Extra sample data for the v2 screens. Same seeded PRNG idea as mock.ts:
   every load looks identical. Each export maps to one backend resource. */
import { rng, pick, between } from '@/lib/utils'
import { menu, customers, onlineOrders, staff, ingredients, suppliers } from '@/data/mock'

const r = rng(99)
const first = ['Aarav', 'Riya', 'Soham', 'Ishita', 'Kabir', 'Neha', 'Arjun', 'Tanvi', 'Debjit', 'Megha', 'Sayan', 'Pooja', 'Zoya', 'Rajat', 'Ritika', 'Vivek', 'Shreya', 'Nikhil', 'Aditi', 'Farhan']
const last = ['Mukherjee', 'Chatterjee', 'Roy', 'Khan', 'Bose', 'Saha', 'Paul', 'Jain', 'Sinha', 'Ganguly', 'Iyer', 'Verma', 'Das', 'Ali']
const person = () => `${pick(r, first)} ${pick(r, last)}`
const phone = () => `+91 9${between(r, 1000, 9999)} ${between(r, 10000, 99999)}`

/* ── Online: refunds ──────────────────────────────────────────── */
export type Refund = { id: string; order: string; customer: string; phone: string; items: string[]; amount: number; orderTotal: number; reason: string; to: 'Wallet' | 'Original method'; status: 'Requested' | 'Approved' | 'Rejected' | 'Auto-approved'; requested: string; photo: boolean; risk: number; channel: string; past: number }
const reasons = ['Item missing', 'Food was cold', 'Wrong item delivered', 'Spilled / leaked', 'Quality issue', 'Late by 30+ min', 'Charged twice']
export const refunds: Refund[] = Array.from({ length: 14 }, (_, i) => {
  const its = Array.from({ length: between(r, 1, 3) }, () => pick(r, menu).name)
  const orderTotal = between(r, 380, 2200)
  return {
    id: `RF-${3400 + i}`, order: `AD-${2400 + between(r, 10, 99)}`, customer: person(), phone: phone(), items: its, orderTotal,
    amount: Math.round(orderTotal * (0.2 + r() * 0.6)), reason: pick(r, reasons), to: r() > 0.4 ? 'Wallet' : 'Original method',
    status: i < 5 ? 'Requested' : pick(r, ['Approved', 'Approved', 'Auto-approved', 'Rejected']), requested: `${between(r, 2, 59)}m ago`,
    photo: r() > 0.45, risk: between(r, 4, 92), channel: pick(r, ['Own App', 'Website', 'Own App']), past: between(r, 0, 5),
  }
})

/* ── Online: riders ───────────────────────────────────────────── */
export type Rider = { id: string; name: string; phone: string; vehicle: string; status: 'Online' | 'On delivery' | 'Offline' | 'Pending approval'; trips: number; rating: number; onTime: number; earnings: number; cod: number; km: number; joined: string; zone: string; hotbag: boolean; lat: number; lng: number }
export const riders: Rider[] = ['Suman Kumar', 'Bapi Mondal', 'Raju Singh', 'Aftab Alam', 'Gopal Das', 'Liton Barman', 'Sonu Kumar', 'Imtiaz Ahmed', 'Prakash Rai', 'Dipak Shaw', 'Mithun Pal'].map((name, i) => ({
  id: `rd${i + 1}`, name, phone: phone(), vehicle: pick(r, ['Bike · EV', 'Bike · Petrol', 'Scooter · EV', 'Cycle']), status: i < 4 ? 'On delivery' : i < 7 ? 'Online' : i < 9 ? 'Offline' : 'Pending approval',
  trips: i >= 9 ? 0 : between(r, 6, 24), rating: +(4.1 + r() * 0.85).toFixed(1), onTime: between(r, 78, 99), earnings: between(r, 640, 1980), cod: between(r, 0, 4200),
  km: between(r, 22, 96), joined: `${between(r, 1, 28)} ${pick(r, ['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov'])}`, zone: pick(r, ['Zone A · Park St', 'Zone B · Ballygunge', 'Zone C · Salt Lake']),
  hotbag: r() > 0.15, lat: 30 + r() * 40, lng: 15 + r() * 70,
}))

/* ── Online: coverage zones (pincodes) ────────────────────────── */
export type Zone = { pin: string; area: string; km: number; customers: number; orders: number; aov: number; eta: number; fee: number; serviceable: boolean; ring: 1 | 2 | 3; x: number; y: number; growth: number }
export const zones: Zone[] = [
  ['700016', 'Park Street'], ['700017', 'Park Circus'], ['700019', 'Ballygunge'], ['700020', 'Bhowanipore'], ['700026', 'Kalighat'], ['700029', 'Gariahat'],
  ['700013', 'Esplanade'], ['700014', 'Sealdah'], ['700071', 'Camac St'], ['700027', 'Alipore'], ['700053', 'Behala'], ['700091', 'Salt Lake V'],
  ['700064', 'Salt Lake I'], ['700156', 'New Town'], ['700084', 'Garia'], ['700046', 'Tiljala'], ['700039', 'Topsia'], ['700107', 'Kasba'],
].map(([pin, area], i) => {
  const km = +(0.6 + i * 0.42 + r() * 0.8).toFixed(1)
  const ring = km < 3 ? 1 : km < 6 ? 2 : 3
  const a = (i / 18) * Math.PI * 2 + r() * 0.3
  return {
    pin, area, km, ring: ring as 1 | 2 | 3, customers: Math.max(0, Math.round(2400 / (km + 0.6) + r() * 300)), orders: Math.round(900 / (km + 0.8) + r() * 80),
    aov: between(r, 520, 880), eta: Math.round(16 + km * 4.2), fee: ring === 1 ? 0 : ring === 2 ? 29 : 49, serviceable: km < 7.4, growth: +(r() * 30 - 8).toFixed(1),
    x: 50 + Math.cos(a) * km * 6.4, y: 50 + Math.sin(a) * km * 6.4,
  }
})

/* ── Growth: wallet ledger ────────────────────────────────────── */
export type WalletTx = { id: string; customer: string; type: 'Credit' | 'Debit' | 'Refund' | 'Bonus' | 'Expired'; amount: number; balance: number; note: string; when: string; expires?: string; by: string }
export const walletTx: WalletTx[] = Array.from({ length: 18 }, (_, i) => {
  const type = pick(r, ['Credit', 'Debit', 'Debit', 'Refund', 'Bonus', 'Expired'] as const)
  const amount = between(r, 25, 600)
  return { id: `WT${8800 + i}`, customer: person(), type, amount, balance: between(r, 0, 1800), note: { Credit: 'Top-up via UPI', Debit: `Paid order AD-${between(r, 2300, 2499)}`, Refund: `Refund RF-${between(r, 3300, 3413)}`, Bonus: pick(r, ['Spin & Win prize', 'Referral bonus', 'Birthday gift', 'Scratch card']), Expired: 'Bonus expired unused' }[type], when: `${between(r, 1, 23)}h ago`, expires: type === 'Bonus' ? `${between(r, 3, 30)} days` : undefined, by: type === 'Refund' ? 'Ananya (Manager)' : 'System' }
})

/* ── Growth: games & offer rules ──────────────────────────────── */
export const spinPrizes = [
  { label: '₹50 off', type: 'Coupon', value: 50, win: 28, color: '#FFC93C', won: 1840 }, { label: 'Free Lassi', type: 'Free item', value: 159, win: 12, color: '#8FD0DA', won: 802 },
  { label: 'Try again', type: 'None', value: 0, win: 22, color: '#FFF6E8', won: 1460 }, { label: '₹25 wallet', type: 'Wallet', value: 25, win: 20, color: '#9FD27F', won: 1312 },
  { label: 'Free delivery', type: 'Free delivery', value: 39, win: 12, color: '#F7B2C4', won: 790 }, { label: '₹100 off', type: 'Coupon', value: 100, win: 5, color: '#FF8A5B', won: 331 },
  { label: 'Free Biryani', type: 'Free item', value: 499, win: 1, color: 'rgb(var(--b500))', won: 61 },
]
export const scratchPrizes = [
  { label: 'Flat ₹75 off next order', type: 'Coupon', win: 30, won: 2210, claimed: 71 }, { label: '₹20 wallet cash', type: 'Wallet', win: 34, won: 2604, claimed: 88 },
  { label: 'Free Gulab Jamun', type: 'Free item', win: 15, won: 1120, claimed: 64 }, { label: '2× Dhaba Club stamps', type: 'Loyalty', win: 12, won: 902, claimed: 93 },
  { label: 'Better luck next time', type: 'None', win: 8, won: 611, claimed: 0 }, { label: 'Free Thali (weekday)', type: 'Free item', win: 1, won: 74, claimed: 58 },
]
export const milestones = [
  { id: 'cm1', name: 'Free delivery', min: 299, reward: 'Delivery fee waived', applies: 'Own App + Web', stack: true, status: 'Live', reached: 6120, uplift: 11.2 },
  { id: 'cm2', name: 'Free Mishti Doi', min: 699, reward: 'Mishti Doi (₹129) free', applies: 'Own App + Web', stack: true, status: 'Live', reached: 2840, uplift: 18.4 },
  { id: 'cm3', name: '10% off', min: 999, reward: '10% up to ₹150', applies: 'Own App', stack: false, status: 'Live', reached: 1190, uplift: 9.8 },
  { id: 'cm4', name: 'Free Gajar Halwa', min: 1499, reward: 'Dessert worth ₹199', applies: 'All online', stack: true, status: 'Scheduled', reached: 0, uplift: 0 },
]
export const firstTime = [
  { id: 'ft1', name: 'Welcome ₹125 off', reward: 'Flat ₹125', min: 399, payment: 'Any', auto: true, status: 'Live', redeemed: 1391, conv: 42.1, cac: 118 },
  { id: 'ft2', name: 'First thali on us (dine-in)', reward: 'Free veg thali', min: 0, payment: 'Any', auto: false, status: 'Live', redeemed: 214, conv: 61.8, cac: 96 },
  { id: 'ft3', name: 'UPI first order 20%', reward: '20% up to ₹100', min: 299, payment: 'UPI only', auto: true, status: 'Paused', redeemed: 408, conv: 33.4, cac: 88 },
  { id: 'ft4', name: 'App download → free lassi', reward: 'Mango Lassi', min: 349, payment: 'Any', auto: true, status: 'Draft', redeemed: 0, conv: 0, cac: 0 },
]

/* ── CRM: segments, pipeline, events ──────────────────────────── */
export const segments = [
  { id: 's1', name: 'Weekend family diners', rule: 'Dine-in · pax ≥ 4 · Sat/Sun · last 60d', size: 1284, aov: 2140, color: 'gold', growth: 6.2, auto: true },
  { id: 's2', name: 'Biryani lovers', rule: 'Ordered biryani ≥ 3 times · any channel', size: 2210, aov: 690, color: 'tang', growth: 11.4, auto: true },
  { id: 's3', name: 'Lapsed regulars', rule: 'Visits ≥ 5 · no order in 45d', size: 412, aov: 940, color: 'pink', growth: -3.1, auto: true },
  { id: 's4', name: 'Office lunch (Sec V)', rule: 'Pincode 700091 · weekdays 12–3pm', size: 866, aov: 410, color: 'sky', growth: 15.8, auto: false },
  { id: 's5', name: 'Veg only', rule: 'Profile: veg-only mode ON', size: 3120, aov: 520, color: 'leaf', growth: 4.1, auto: true },
  { id: 's6', name: 'High value, low frequency', rule: 'AOV ≥ ₹1,800 · visits ≤ 2', size: 318, aov: 2460, color: 'red', growth: 2.7, auto: false },
]
export type Deal = { id: string; name: string; company: string; stage: 'Lead' | 'Contacted' | 'Tasting' | 'Proposal' | 'Won' | 'Lost'; value: number; type: string; owner: string; next: string; label: string; days: number }
const comps = ['TCS Sec V', 'Wipro Salt Lake', 'St. Xavier\'s Alumni', 'IIM Calcutta Club', 'Ballygunge Club', 'Accenture', 'HDFC Bank Zone', 'Rotary Kolkata', 'Sharma Wedding', 'Infosys Rajarhat', 'Apollo Hospital', 'Lions Club']
export const deals: Deal[] = comps.map((company, i) => ({
  id: `d${i}`, name: person(), company, stage: (['Lead', 'Lead', 'Contacted', 'Contacted', 'Tasting', 'Tasting', 'Proposal', 'Proposal', 'Won', 'Won', 'Lost', 'Lead'] as const)[i],
  value: between(r, 18, 420) * 1000, type: pick(r, ['Corporate lunch', 'Party order', 'Wedding catering', 'Monthly tiffin', 'Event']), owner: pick(r, ['Ananya', 'Rohit', 'Priya']),
  next: pick(r, ['Call back Thu', 'Send menu PDF', 'Tasting Sat 1pm', 'Share quote', 'Follow up']), label: pick(r, ['Hot', 'B2B', 'Repeat', 'Referral']), days: between(r, 1, 21),
}))
export const events = (cid: string) => {
  const c = customers.find((x) => x.id === cid) ?? customers[0]
  const rr = rng(cid.length * 31 + c.visits)
  const kinds = [['app_open', 'Opened the app', 'sky'], ['menu_view', 'Viewed Biryani & Rice', 'gold'], ['add_cart', 'Added Butter Chicken to cart', 'tang'], ['coupon', 'Applied WINTER25', 'pink'], ['order', 'Placed order AD-2481 · ₹712', 'leaf'], ['rate', 'Rated 5★ “did we honour your requests: yes”', 'gold'], ['spin', 'Won ₹25 on Spin & Win', 'pink'], ['visit', 'Dine-in visit · Table T6 · 4 pax', 'red'], ['wa', 'Replied to WhatsApp campaign', 'leaf'], ['cart_left', 'Abandoned cart · ₹540', 'red']]
  return Array.from({ length: 14 }, (_, i) => { const k = kinds[Math.floor(rr() * kinds.length)]; return { id: i, type: k[0], text: k[1], tone: k[2], when: `${i === 0 ? 'Today' : `${i}d ago`} · ${between(rr, 10, 22)}:${String(between(rr, 0, 59)).padStart(2, '0')}`, device: pick(rr, ['Android · App 3.4.1', 'iPhone · App 3.4.1', 'Web · Chrome', 'POS · Park St']) } })
}

/* ── Online: tiffin & app funnel ──────────────────────────────── */
export const tiffinPlans = [
  { name: 'Veg Office Lunch', meals: '5 / week', price: 649, subs: 184, churn: 6.1, skip: 12, color: 'leaf' },
  { name: 'Non-veg Dinner', meals: '6 / week', price: 1099, subs: 96, churn: 8.4, skip: 9, color: 'tang' },
  { name: 'Student Thali', meals: '6 / week', price: 549, subs: 141, churn: 11.2, skip: 15, color: 'gold' },
  { name: 'Diet Protein Bowl', meals: '5 / week', price: 899, subs: 47, churn: 5.0, skip: 7, color: 'sky' },
]
export const funnel = [
  { step: 'App + web sessions', n: 48210 }, { step: 'Viewed a dish', n: 31480 }, { step: 'Added to cart', n: 12640 }, { step: 'Reached checkout', n: 7820 }, { step: 'Paid', n: 6214 },
]

/* ── Service ──────────────────────────────────────────────────── */
export const waitlist = [
  { id: 'w1', name: 'Mehta family', pax: 6, quoted: 25, waited: 18, phone: phone(), pref: 'Charpai / outdoor', sms: true, kids: true },
  { id: 'w2', name: 'Aditi + 1', pax: 2, quoted: 10, waited: 12, phone: phone(), pref: 'Any', sms: true, kids: false },
  { id: 'w3', name: 'Rohan (office)', pax: 8, quoted: 35, waited: 9, phone: phone(), pref: 'Private dining', sms: false, kids: false },
  { id: 'w4', name: 'Sen couple', pax: 2, quoted: 10, waited: 4, phone: phone(), pref: 'Window', sms: true, kids: false },
  { id: 'w5', name: 'Farhan & friends', pax: 5, quoted: 20, waited: 2, phone: phone(), pref: 'Terrace', sms: true, kids: false },
]
export const tableCalls = [
  { table: 'T6', type: 'Call waiter', wait: 1.2, guests: 4, tab: 2840, phones: 3 }, { table: 'C2', type: 'Ask for bill', wait: 3.4, guests: 2, tab: 1180, phones: 2 },
  { table: 'T11', type: 'Water refill', wait: 0.4, guests: 5, tab: 3960, phones: 4 }, { table: 'B4', type: 'Order placed from phone', wait: 0.1, guests: 2, tab: 760, phones: 1 },
]
export const kitchenRequests = [
  { id: 'kr1', order: 'AD-2481', item: 'Butter Chicken', req: 'Less spicy, no cream', who: 'Riya C.', channel: 'Own App', status: 'Honoured', verified: 'Rated: yes', station: 'Curry' },
  { id: 'kr2', order: 'T6 · KOT 2061', item: 'Dal Makhani', req: 'Jain — no onion, no garlic', who: 'Table T6', channel: 'Dine-in', status: 'Cooking', verified: '—', station: 'Curry' },
  { id: 'kr3', order: 'AD-2479', item: 'Tandoori Chicken', req: 'Extra charred, lemon on side', who: 'Kabir M.', channel: 'Own App', status: 'Honoured', verified: 'Rated: yes', station: 'Tandoor' },
  { id: 'kr4', order: 'SW-882104', item: 'Paneer Tikka', req: 'Nut allergy!', who: 'Swiggy guest', channel: 'Swiggy', status: 'Flagged', verified: 'Chef confirmed', station: 'Tandoor' },
  { id: 'kr5', order: 'AD-2470', item: 'Chicken Biryani', req: 'Extra raita, no egg', who: 'Neha A.', channel: 'Website', status: 'Missed', verified: 'Rated: no', station: 'Curry' },
  { id: 'kr6', order: 'T2 · KOT 2058', item: 'Garlic Naan', req: 'Well done, butter separately', who: 'Table T2', channel: 'Dine-in', status: 'Honoured', verified: 'Captain checked', station: 'Tandoor' },
  { id: 'kr7', order: 'AD-2468', item: 'Mango Lassi', req: 'No sugar', who: 'Arjun B.', channel: 'Own App', status: 'Honoured', verified: 'Rated: yes', station: 'Cold' },
]

/* ── Supply ───────────────────────────────────────────────────── */
export const procurement = [
  { id: 'PR-1182', item: 'Chicken (curry cut)', qty: 120, unit: 'kg', vendor: 'Arambagh Fresh', price: 284, avg: 291, status: 'Received', reserved: 20, sent: 80, left: 20 },
  { id: 'PR-1183', item: 'Basmati rice (1121)', qty: 500, unit: 'kg', vendor: 'Burrabazar Traders', price: 114, avg: 118, status: 'Partially sent', reserved: 0, sent: 300, left: 200 },
  { id: 'PR-1184', item: 'Paneer', qty: 60, unit: 'kg', vendor: 'Amul Dist.', price: 392, avg: 380, status: 'Ordered', reserved: 10, sent: 0, left: 60 },
  { id: 'PR-1185', item: 'Mustard oil', qty: 150, unit: 'L', vendor: 'Fortune Wholesale', price: 171, avg: 168, status: 'Requested', reserved: 0, sent: 0, left: 0 },
  { id: 'PR-1186', item: 'Mutton (bone-in)', qty: 45, unit: 'kg', vendor: 'Rehmania Meats', price: 812, avg: 780, status: 'Received', reserved: 0, sent: 40, left: 5 },
  { id: 'PR-1187', item: 'Butter (white)', qty: 40, unit: 'kg', vendor: 'Amul Dist.', price: 515, avg: 520, status: 'Received', reserved: 5, sent: 30, left: 5 },
]
export const countSheet = ingredients.map((g, i) => {
  const rr = rng(i + 3)
  const expected = g.stock
  const counted = +(expected * (0.9 + rr() * 0.14)).toFixed(1)
  return { ...g, expected, counted, variance: +(counted - expected).toFixed(1), value: Math.round((counted - expected) * g.cost) }
})
export const vendorScore = suppliers.map((s, i) => { const rr = rng(i + 77); return { ...s, quality: between(rr, 72, 98), price: between(rr, 60, 96), fill: between(rr, 82, 100), returns: +(rr() * 4).toFixed(1), spend: between(rr, 40, 640) * 1000, trend: Array.from({ length: 8 }, () => between(rr, 80, 120)) } })

/* ── Finance ──────────────────────────────────────────────────── */
export const cashflow = Array.from({ length: 12 }, (_, i) => { const w = i + 1; const inflow = between(r, 980, 1340) * 1000; const outflow = between(r, 760, 1180) * 1000; return { week: `W${w}`, inflow, outflow, net: inflow - outflow } })
export const budgets = [
  { head: 'Net sales', budget: 4460000, actual: 4526300, good: 'up' }, { head: 'Food cost', budget: 1338000, actual: 1371400, good: 'down' },
  { head: 'Staff cost', budget: 820000, actual: 812000, good: 'down' }, { head: 'Rent & utilities', budget: 480000, actual: 486000, good: 'down' },
  { head: 'Aggregator commission', budget: 390000, actual: 402600, good: 'down' }, { head: 'Marketing', budget: 120000, actual: 124000, good: 'down' },
  { head: 'Repairs & maintenance', budget: 60000, actual: 41200, good: 'down' }, { head: 'EBITDA', budget: 1212000, actual: 1232100, good: 'up' },
]
export const payables = [
  { party: 'Arambagh Fresh', type: 'Vendor', amount: 184200, due: 'Today', age: 30, status: 'Due' }, { party: 'Bay Seafoods', type: 'Vendor', amount: 96400, due: 'In 3 days', age: 27, status: 'Upcoming' },
  { party: 'Amul Distributor', type: 'Vendor', amount: 61800, due: 'Overdue 4d', age: 34, status: 'Overdue' }, { party: 'Landlord — Park St', type: 'Rent', amount: 320000, due: '10 Dec', age: 0, status: 'Upcoming' },
  { party: 'CESC Electricity', type: 'Utility', amount: 68200, due: '14 Dec', age: 0, status: 'Upcoming' },
]
export const receivables = [
  { party: 'TCS Sec V (corporate lunch)', amount: 142000, age: 18, limit: 250000, status: 'Within terms' }, { party: 'Ballygunge Club (event)', amount: 86000, age: 41, limit: 100000, status: 'Overdue' },
  { party: 'Sharma wedding (balance)', amount: 210000, age: 6, limit: 300000, status: 'Within terms' }, { party: 'Apollo Hospital canteen', amount: 54800, age: 63, limit: 60000, status: 'Overdue' },
  { party: 'ONDC settlement', amount: 47458, age: 9, limit: 0, status: 'Pending' },
]

/* ── People ───────────────────────────────────────────────────── */
export const attendance = staff.map((s, i) => { const rr = rng(i + 11); return { ...s, days: Array.from({ length: 14 }, () => { const x = rr(); return x > 0.9 ? 'A' : x > 0.8 ? 'L' : x > 0.74 ? 'O' : 'P' }), late: between(rr, 0, 6), ot: between(rr, 0, 18), clockIn: `${between(rr, 9, 17)}:${String(between(rr, 0, 59)).padStart(2, '0')}` } })
export const checklists = [
  { name: 'Opening — kitchen', items: ['Gas & burners checked', 'Fridge temps logged (≤ 4°C)', 'Tandoor fired by 11:30', 'Gravy bases thawed & tasted', 'Mise en place per par sheet', 'Hand-wash station stocked'], done: 6, owner: 'Chef Arjun', due: '11:30', photo: true },
  { name: 'Opening — floor', items: ['Tables set & wiped', 'Menus & QR stands clean', 'Restrooms checked', 'Music & lights on', 'Float cash counted'], done: 5, owner: 'Ananya', due: '12:00', photo: false },
  { name: 'Hygiene — hourly', items: ['Sanitise pass counter', 'Change chopping boards', 'Bin liners < ¾ full', 'Floor dry & clean'], done: 2, owner: 'Sourav', due: 'Every hour', photo: true },
  { name: 'Closing — full outlet', items: ['Gas off & logged', 'Leftovers labelled & dated', 'Wastage entered', 'Day close & Z-report', 'Deep clean tandoor', 'CCTV check & lock up'], done: 0, owner: 'Ananya', due: '23:45', photo: true },
]

/* ── Insights ─────────────────────────────────────────────────── */
export const cohorts = ['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map((m, i) => ({ m, size: between(r, 820, 1460), ret: Array.from({ length: 7 - i }, (_, k) => (k === 0 ? 100 : Math.round(Math.max(8, 52 * Math.pow(0.8, k - 1) + (r() * 8 - 4))))) }))
export const anomalies = [
  { sev: 'high', title: 'Voids spiked at Salt Lake after 22:00', body: '14 voids by one cashier login (Vikram) vs 3/night usual. ₹6,840 value.', when: 'Last night', who: 'Vikram R.', metric: '+367%' },
  { sev: 'high', title: 'Paneer usage 22% above recipe', body: 'Sold 188 paneer dishes, consumed 26.4 kg vs 21.6 kg expected. Check portioning at Tandoor.', when: 'This week', who: 'Tandoor station', metric: '+22%' },
  { sev: 'med', title: 'Manager discounts on cash bills only', body: '9 of 11 manual discounts were on cash payments. Worth a quick look.', when: '3 days', who: 'Park Street', metric: '82%' },
  { sev: 'med', title: 'Zomato cancellations doubled', body: '6.1% cancels vs 2.9% avg — most “restaurant took too long”. Kitchen load at 20:30–21:30.', when: 'This week', who: 'Zomato', metric: '2.1×' },
  { sev: 'low', title: 'Own-app orders jumped in New Town', body: '+38% after the Instagram reel. Consider a rider shift extension there.', when: 'Today', who: 'New Town', metric: '+38%' },
]

/* ── Org ──────────────────────────────────────────────────────── */
export const franchisees = [
  { name: 'Apna Dhaba — Durgapur', owner: 'S. Agarwal', since: '2024', sales: 2140000, royalty: 6, paid: true, audit: 92, grade: 'A' },
  { name: 'Apna Dhaba — Siliguri', owner: 'P. Tamang', since: '2025', sales: 1680000, royalty: 6, paid: true, audit: 84, grade: 'B' },
  { name: 'Apna Dhaba — Asansol', owner: 'R. Khan', since: '2025', sales: 1220000, royalty: 5, paid: false, audit: 71, grade: 'C' },
  { name: 'Apna Dhaba — Bhubaneswar', owner: 'M. Patnaik', since: '2026', sales: 980000, royalty: 5, paid: true, audit: 88, grade: 'B' },
]
export const alertRules = [
  { name: 'Food cost above 33% (daily)', channel: 'WhatsApp', to: 'Owner', on: true, fired: 3 }, { name: 'KOT waiting > 20 min', channel: 'KDS + Push', to: 'Chef, Manager', on: true, fired: 41 },
  { name: 'Void or discount > ₹500', channel: 'WhatsApp', to: 'Owner', on: true, fired: 7 }, { name: 'Rating below 3★ anywhere', channel: 'Push + Email', to: 'Manager', on: true, fired: 5 },
  { name: 'Stock below reorder level', channel: 'Push', to: 'Store, Chef', on: true, fired: 22 }, { name: 'Cash drawer short > ₹200', channel: 'WhatsApp', to: 'Owner', on: true, fired: 1 },
  { name: 'Aggregator payout mismatch', channel: 'Email', to: 'Accounts', on: true, fired: 2 }, { name: 'Staff late > 15 min', channel: 'Push', to: 'Manager', on: false, fired: 0 },
]
export const apiKeys = [
  { name: 'Apna Dhaba customer app', key: 'sk_live_••••••••4f2a', scope: 'orders, menu, customers', created: '12 Aug', last: '2s ago' },
  { name: 'Tally connector', key: 'sk_live_••••••••91bc', scope: 'finance:read', created: '03 Sep', last: '4h ago' },
  { name: 'Rider app', key: 'sk_live_••••••••7d10', scope: 'deliveries, riders', created: '12 Aug', last: '9s ago' },
]
export const webhooks = [
  { url: 'https://app.apnadhaba.example/hooks/order', events: 'order.created, order.status', ok: 99.8 }, { url: 'https://hooks.slack.example/T0/B1', events: 'alert.fired', ok: 100 },
]

export const busyOrders = onlineOrders
