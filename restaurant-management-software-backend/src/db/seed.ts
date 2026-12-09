/* Demo data for "Apna Dhaba": 3 outlets, 40 dishes with recipes, 30 days of order history, live orders, stock, staff, offers.
   Run:  npm run seed      (safe to run twice: it skips if the demo business already exists) */
import bcrypt from 'bcryptjs'
import { config } from '../config.js'
import { createDb, type Db, type Queryable } from './index.js'
import { migrate } from './migrate.js'
import { MENU } from './seed-menu.js'
import { computeTotals } from '../lib/money.js'

const rng = (seed: number) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const R = rng(20261209)
const pick = <T,>(a: T[]) => a[Math.floor(R() * a.length)]
const wpick = <T,>(a: [T, number][]) => { let x = R() * a.reduce((s, [, w]) => s + w, 0); for (const [v, w] of a) { if ((x -= w) <= 0) return v } return a[0][0] }

const INGREDIENTS: [string, string, number, number][] = [ // name, unit, ₹ per unit, par per outlet
  ['Paneer', 'kg', 360, 14], ['Chicken', 'kg', 220, 30], ['Mutton', 'kg', 720, 14], ['Fish (bhetki/rohu)', 'kg', 380, 14], ['Prawns', 'kg', 620, 8],
  ['Basmati rice', 'kg', 110, 45], ['Atta', 'kg', 42, 40], ['Maida', 'kg', 40, 25], ['Dal & rajma', 'kg', 140, 20], ['Onion-tomato base', 'kg', 50, 60],
  ['Butter & cream', 'kg', 520, 10], ['Cooking oil', 'l', 140, 40], ['Spice mix', 'kg', 800, 6], ['Sweet base (khoa, sugar)', 'kg', 300, 10], ['Beverage base', 'l', 90, 30], ['Bar stock', 'pc', 190, 60], ['Vegetables', 'kg', 60, 50],
]
const VENDORS: [string, string, number][] = [['Kolkata Fresh Meats', 'Meat & fish', 1], ['Sealdah Mandi Traders', 'Vegetables', 1], ['Gupta Dairy', 'Dairy', 1], ['Bharat Grain Store', 'Grocery', 2], ['Royal Spirits Wholesale', 'Bar', 3]]
const VENDOR_OF: Record<string, number> = { Paneer: 2, Chicken: 0, Mutton: 0, 'Fish (bhetki/rohu)': 0, Prawns: 0, 'Basmati rice': 3, Atta: 3, Maida: 3, 'Dal & rajma': 3, 'Onion-tomato base': 1, 'Butter & cream': 2, 'Cooking oil': 3, 'Spice mix': 3, 'Sweet base (khoa, sugar)': 2, 'Beverage base': 2, 'Bar stock': 4, Vegetables: 1 }
const NAMES = ['Aarav', 'Riya', 'Kabir', 'Ishita', 'Neha', 'Arjun', 'Sourav', 'Ananya', 'Rohit', 'Priya', 'Debashis', 'Tanvi', 'Rahul', 'Sneha', 'Vikram', 'Mitali', 'Amit', 'Pooja', 'Subrata', 'Kavya']
const SURN = ['Sharma', 'Das', 'Banerjee', 'Gupta', 'Roy', 'Ghosh', 'Mehta', 'Singh', 'Chatterjee', 'Paul', 'Sen', 'Jain']

function recipeFor(name: string, cat: string, veg: boolean): [string, number][] {
  const n = name.toLowerCase()
  const main = /paneer|kofta|malai kofta/.test(n) ? 'Paneer' : /prawn/.test(n) ? 'Prawns' : /fish|bhetki|rohu/.test(n) ? 'Fish (bhetki/rohu)' : /mutton|lamb|galouti|rogan|mangsho|keema/.test(n) ? 'Mutton'
    : /chicken|tikka masala|butter chicken|tandoori|kebab|murgh|wings|egg/.test(n) && !veg ? 'Chicken' : cat === 'Biryani & Rice' ? 'Basmati rice' : cat === 'Breads' ? 'Atta' : /dal|rajma|chole/.test(n) ? 'Dal & rajma'
    : cat === 'Desserts' ? 'Sweet base (khoa, sugar)' : cat === 'Beverages' ? 'Beverage base' : cat === 'Bar' ? 'Bar stock' : 'Vegetables'
  if (cat === 'Bar') return [['Bar stock', 1]]
  const lines: [string, number][] = [[main, 0.58]]
  if (!['Beverages', 'Desserts', 'Breads'].includes(cat)) lines.push(['Onion-tomato base', 0.2], ['Spice mix', 0.1], ['Cooking oil', 0.07])
  if (/butter|makhani|malai|cream|korma/.test(n)) lines.push(['Butter & cream', 0.15])
  return lines
}

export async function seed(db: Db, opts: { history?: boolean; days?: number } = {}) {
  await migrate(db)
  if (await db.one("select 1 from orgs where slug = 'apna-dhaba'")) { console.log('Demo business already exists. Skipping seed.'); return }
  const demo = config.NODE_ENV !== 'production'
  const hash = await bcrypt.hash(config.SEED_OWNER_PASSWORD, 11), pin = await bcrypt.hash('1234', 10)

  await db.tx(async (q) => {
    const org = (await q.one<any>("insert into orgs (name, slug, legal_name, gstin, fssai, phone, email, address, settings) values ('Apna Dhaba','apna-dhaba','Apna Dhaba Foods Pvt Ltd','19AAKCS4821M1Z3','12824999000731','+913340001122','hello@apnadhaba.example','22 Park Street, Kolkata 700016', $1) returning id", [JSON.stringify({ service_rate: 5, packing_per_item_paise: 1000, commission_pct: { swiggy: 22, zomato: 22, ondc: 8, magicpin: 15 } })]))!.id as string

    const outletDefs: [string, string, string, number, number][] = [['Park Street', 'PKS', 'Kolkata', 22.5537, 88.3519], ['Salt Lake', 'SLK', 'Kolkata', 22.5867, 88.4171], ['New Town', 'NWT', 'Kolkata', 22.5800, 88.4700]]
    const outlets: any[] = []
    for (const [name, code, city, lat, lng] of outletDefs) outlets.push(await q.one<any>('insert into outlets (org_id, name, code, city, lat, lng, phone, address) values ($1,$2,$3,$4,$5,$6,$7,$8) returning *', [org, name, code, city, lat, lng, '+913340001122', `${name}, ${city}`]))

    // staff
    const staff: Record<string, any> = {}
    const people: [string, string, string, number][] = [['Owner', 'owner', config.SEED_OWNER_EMAIL, 0], ...(demo ? [['Meera Manager', 'manager', 'manager@apnadhaba.local', 55000], ['Rahul Cashier', 'cashier', 'cashier@apnadhaba.local', 22000], ['Imran Captain', 'captain', 'captain@apnadhaba.local', 20000], ['Chef Bhola', 'chef', 'chef@apnadhaba.local', 48000], ['Anita Accounts', 'accountant', 'accounts@apnadhaba.local', 38000], ['Sanjay Rider', 'rider', 'rider@apnadhaba.local', 16000]] as [string, string, string, number][] : [])]
    for (const [name, role, email, sal] of people) staff[role] = await q.one<any>('insert into users (org_id, name, email, role, password_hash, pin_hash, outlet_ids, salary_paise) values ($1,$2,$3,$4,$5,$6,$7,$8) returning *', [org, name, email, role, hash, role === 'owner' ? null : pin, role === 'owner' ? [] : [outlets[0].id], sal * 100])

    // menu
    const cats: Record<string, string> = {}
    for (const [i, c] of [...new Set(MENU.map((m) => m[1]))].entries()) cats[c] = (await q.one<any>('insert into menu_categories (org_id, name, sort) values ($1,$2,$3) returning id', [org, c, i]))!.id
    const vend: any[] = []
    for (const [name, category, lead] of VENDORS) vend.push(await q.one<any>('insert into vendors (org_id, name, category, lead_days, phone) values ($1,$2,$3,$4,$5) returning *', [org, name, category, lead, '+9198300' + String(10000 + Math.floor(R() * 89999))]))
    const ing: Record<string, any> = {}
    for (const [name, unit, cost, par] of INGREDIENTS) ing[name] = await q.one<any>('insert into ingredients (org_id, name, unit, cost_paise, par_level, vendor_id) values ($1,$2,$3,$4,$5,$6) returning *', [org, name, unit, cost * 100, par, vend[VENDOR_OF[name]].id])
    const items: any[] = []; const recipeMap = new Map<string, [string, number][]>()
    for (const [i, [name, cat, price, cost, veg, station, pop, prep, tags]] of MENU.entries()) {
      const lines = recipeFor(name, cat, veg)
      const rec = lines.map(([g, share]) => [g, cat === 'Bar' ? 1 : (cost * 100 * share) / ing[g].cost_paise] as [string, number])
      const plate = Math.round(rec.reduce((a, [g, qty]) => a + qty * ing[g].cost_paise, 0))
      const it = await q.one<any>('insert into menu_items (org_id, category_id, name, price_paise, cost_paise, veg, station, prep_minutes, tags, sort, description) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) returning *', [org, cats[cat], name, price * 100, plate, veg, station, prep, tags ?? [], i, `${name} from the Apna Dhaba kitchen`])
      items.push({ ...it, pop })
      for (const [g, qty] of rec) await q.query('insert into recipes (item_id, ingredient_id, qty) values ($1,$2,$3)', [it.id, ing[g].id, Math.round(qty * 10000) / 10000])
      recipeMap.set(it.id, rec)
    }
    const spiceGroup = await q.one<any>("insert into modifier_groups (org_id, item_id, name) values ($1,$2,'Spice level') returning id", [org, items[0].id])
    for (const [n, p] of [['Mild', 0], ['Medium', 0], ['Hot', 0], ['Extra cheese', 4000]] as [string, number][]) await q.query('insert into modifiers (group_id, name, price_paise) values ($1,$2,$3)', [spiceGroup.id, n, p])

    // floor, stock
    const tables: Record<string, any[]> = {}
    for (const o of outlets) { tables[o.id] = []; for (let t = 1; t <= 14; t++) tables[o.id].push(await q.one<any>('insert into dining_tables (org_id, outlet_id, name, seats, section, x, y) values ($1,$2,$3,$4,$5,$6,$7) returning *', [org, o.id, `T${t}`, t % 3 === 0 ? 6 : t % 2 === 0 ? 4 : 2, t <= 8 ? 'Main hall' : 'Courtyard', (t - 1) % 5, Math.floor((t - 1) / 5)])) }
    for (const o of outlets) for (const [name] of INGREDIENTS) { const par = ing[name].par_level; await q.query('insert into stock (outlet_id, ingredient_id, qty) values ($1,$2,$3)', [o.id, ing[name].id, Math.round(par * (0.35 + R() * 1.25) * 10) / 10]) }

    // customers
    const customers: any[] = []
    for (let i = 0; i < 60; i++) customers.push(await q.one<any>('insert into customers (org_id, name, phone, tags, birthday) values ($1,$2,$3,$4,$5) returning *', [org, `${pick(NAMES)} ${pick(SURN)}`, `+9198${String(30000000 + i * 137531).slice(0, 8)}`, i % 9 === 0 ? ['vip'] : [], R() < 0.3 ? `199${Math.floor(R() * 9)}-${String(1 + Math.floor(R() * 12)).padStart(2, '0')}-${String(1 + Math.floor(R() * 27)).padStart(2, '0')}` : null]))

    // offers, delivery
    for (const [code, desc, type, value, min, max, first, ch] of [['WELCOME100', 'Flat ₹100 off your first order', 'flat', 10000, 39900, null, true, ['app', 'website']], ['FREEDEL', 'Free delivery above ₹299', 'free_delivery', 0, 29900, null, false, ['app', 'website']], ['DHABA10', '10% off, up to ₹150', 'percent', 10, 59900, 15000, false, []], ['WINTER25', '25% off winter specials, up to ₹250', 'percent', 25, 79900, 25000, false, ['app']]] as any[])
      await q.query('insert into coupons (org_id, code, description, type, value, min_order_paise, max_discount_paise, first_time_only, channels) values ($1,$2,$3,$4,$5,$6,$7,$8,$9)', [org, code, desc, type, value, min, max, first, ch])
    for (const [name, pins, fee, minO, eta] of [['Park Street & Ballygunge', ['700016', '700017', '700019'], 2900, 19900, 25], ['Salt Lake & Beliaghata', ['700091', '700064', '700010'], 3900, 24900, 35], ['South Kolkata', ['700020', '700026', '700029'], 4900, 29900, 45]] as any[])
      await q.query('insert into zones (org_id, outlet_id, name, pincodes, fee_paise, min_order_paise, eta_min, radius_km) values ($1,$2,$3,$4,$5,$6,$7,$8)', [org, outlets[0].id, name, pins, fee, minO, eta, fee > 4000 ? 9 : fee > 3000 ? 6 : 3])
    const riders: any[] = []
    for (const [name, status, cash] of [['Sanjay Rider', 'available', 640000], ['Bikash Mondal', 'busy', 215000], ['Raju Shaw', 'available', 0], ['Amit Pal', 'offline', 98000], ['Tarun Das', 'pending_approval', 0]] as any[])
      riders.push(await q.one<any>('insert into riders (org_id, outlet_id, name, phone, status, cash_held_paise) values ($1,$2,$3,$4,$5,$6) returning *', [org, outlets[0].id, name, '+9190000' + String(10000 + Math.floor(R() * 89999)), status, cash]))

    // customer-app themes
    await q.query("insert into themes (org_id, name, tokens, sections, banners, status, published_at) values ($1,'Sketchbook Kraft',$2,$3,$4,'published', now())", [org,
      JSON.stringify({ primary: '#D7381A', ink: '#17110E', paper: '#F7ECD9', card: '#FFF8EC', kraft: '#E4C99D', haldi: '#FFC93C', hara: '#3E8B3A', muted: '#6E6157' }),
      JSON.stringify(['hero', 'categories', 'bestsellers', 'offers', 'tiffin', 'tables'].map((id) => ({ id, visible: true }))), JSON.stringify([{ title: 'Kya khayenge aaj?', subtitle: 'Tandoor is hot, at your door in 24 min' }])])
    await q.query("insert into themes (org_id, name, tokens, sections, banners, status) values ($1,'Diwali Night',$2,'[]',$3,'draft')", [org, JSON.stringify({ primary: '#E27110', ink: '#FFF3D6', paper: '#2B1B3D', card: '#3A2752', haldi: '#FFC93C' }), JSON.stringify([{ title: 'Diwali thali is here', subtitle: 'Order by 6 PM for tonight' }])])

    /* ───────── history ───────── */
    const days = opts.days ?? 30
    const weight = items.map((i) => i.pop as number)
    const pickItem = () => { const t = weight.reduce((a, b) => a + b, 0); let x = R() * t; for (let i = 0; i < items.length; i++) if ((x -= weight[i]) <= 0) return items[i]; return items[0] }
    const usage: Record<string, Record<string, number>> = {} // `${outlet}|${date}` -> ingredient -> qty
    let counter = 0
    const cust = new Map<string, { visits: number; spend: number; last: Date }>()
    if (opts.history !== false) {
      for (let d = days; d >= 0; d--) {
        const date = new Date(); date.setUTCHours(0, 0, 0, 0); date.setUTCDate(date.getUTCDate() - d)
        const iso = date.toISOString().slice(0, 10), dow = date.getUTCDay(), boost = dow === 5 || dow === 6 ? 1.5 : dow === 0 ? 1.3 : 1
        for (const o of outlets) {
          const n = Math.round((o.code === 'PKS' ? 26 : 16) * boost * (0.85 + R() * 0.3)); let num = 0
          for (let k = 0; k < n; k++) {
            const channel = wpick<string>([['pos', 38], ['qr', 8], ['app', 14], ['website', 4], ['swiggy', 20], ['zomato', 16]])
            const type = ['pos', 'qr'].includes(channel) ? (R() < 0.82 ? 'dine_in' : 'takeaway') : 'delivery'
            const lines = Array.from({ length: 1 + Math.floor(R() * 4) }, () => ({ it: pickItem(), qty: wpick<number>([[1, 70], [2, 22], [3, 8]]) }))
            const t = computeTotals(lines.map((l) => ({ price_paise: l.it.price_paise, qty: l.qty, tax_rate: Number(l.it.tax_rate) })), { type: type as any, discount_paise: R() < 0.15 ? Math.round(lines.reduce((a, l) => a + l.it.price_paise * l.qty, 0) * 0.1) : 0, delivery_fee_paise: type === 'delivery' ? 3900 : 0 })
            const hour = wpick<number>([[12, 6], [13, 12], [14, 8], [15, 3], [19, 10], [20, 16], [21, 14], [22, 7]])
            const at = new Date(date.getTime() + ((hour - 5.5) * 60 + Math.floor(R() * 60)) * 60000)
            if (at.getTime() > Date.now() - 20 * 60000) continue // nothing in the future
            const c = R() < 0.55 ? pick(customers) : null
            const table = type === 'dine_in' ? pick(tables[o.id]).id : null
            const order = await q.one<any>(`insert into orders (org_id, outlet_id, number, business_day, channel, type, status, table_id, customer_id, guests, subtotal_paise, discount_paise, service_paise, packing_paise, delivery_fee_paise, tax_paise, round_off_paise, total_paise, paid_paise, created_at, closed_at, updated_at)
              values ($1,$2,$3,$4,$5,$6,'completed',$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$17,$18,$18,$18) returning id`,
              [org, o.id, ++num, iso, channel, type, table, c?.id ?? null, type === 'dine_in' ? 1 + Math.floor(R() * 5) : null, t.subtotal, t.discount, t.service, t.packing, t.delivery_fee, t.tax, t.round_off, t.total, at.toISOString()])
            const vals: any[] = []; const ph = lines.map((l, i) => { vals.push(order.id, l.it.id, l.it.name, l.it.station, l.qty, l.it.price_paise, l.it.cost_paise, l.it.tax_rate); return `($${i * 8 + 1},$${i * 8 + 2},$${i * 8 + 3},$${i * 8 + 4},$${i * 8 + 5},$${i * 8 + 6},$${i * 8 + 7},$${i * 8 + 8})` })
            await q.query(`insert into order_items (order_id, item_id, name, station, qty, price_paise, cost_paise, tax_rate) values ${ph.join(',')}`, vals)
            const stations = [...new Set(lines.map((l) => l.it.station as string))]
            for (const st of stations) await q.query("insert into kots (org_id, outlet_id, order_id, number, station, status, created_at, ready_at, served_at) values ($1,$2,$3,$4,$5,'served',$6,$7,$7)", [org, o.id, order.id, ++counter, st, at.toISOString(), new Date(at.getTime() + (6 + R() * (st === 'Curry' || st === 'Tandoor' ? 14 : 8)) * 60000).toISOString()])
            const method = ['swiggy', 'zomato'].includes(channel) ? 'online' : wpick<string>([['upi', 55], ['card', 15], ['cash', 22], ['wallet', 3], ['online', channel === 'app' || channel === 'website' ? 100 : 0]])
            await q.query('insert into payments (org_id, order_id, method, amount_paise, created_at) values ($1,$2,$3,$4,$5)', [org, order.id, method, t.total, at.toISOString()])
            const key = `${o.id}|${iso}`; usage[key] ??= {}
            for (const l of lines) for (const [g, qty] of recipeMap.get(l.it.id)!) usage[key][g] = (usage[key][g] ?? 0) + qty * l.qty
            if (c) { const s = cust.get(c.id) ?? { visits: 0, spend: 0, last: at }; s.visits++; s.spend += t.total; if (at > s.last) s.last = at; cust.set(c.id, s) }
            if (R() < 0.07) await q.query('insert into reviews (org_id, order_id, customer_id, rating, comment, source, created_at) values ($1,$2,$3,$4,$5,$6,$7)', [org, order.id, c?.id ?? null, wpick<number>([[5, 50], [4, 28], [3, 10], [2, 7], [1, 5]]), pick(['Loved the butter chicken!', 'Naan was cold', 'Great service', 'Delivery was late', 'Best biryani in the area', 'Portion was small', 'Tandoori was perfect']), pick(['google', 'app', 'zomato']), at.toISOString()])
          }
        }
      }
      for (const [key, m] of Object.entries(usage)) { const [oid, iso] = key.split('|'); for (const [g, qty] of Object.entries(m)) await q.query("insert into stock_moves (org_id, outlet_id, ingredient_id, qty_delta, reason, created_at) values ($1,$2,$3,$4,'sale',$5)", [org, oid, ing[g].id, -Math.round(qty * 1000) / 1000, `${iso}T08:00:00Z`]) }
      for (const [id, s] of cust) await q.query('update customers set visits = $2, spend_paise = $3, last_order_at = $4, points = $5 where id = $1', [id, s.visits, s.spend, s.last.toISOString(), Math.floor(s.spend / 1000)])
    }

    /* ───────── today: live service ───────── */
    let o0 = outlets[0]
    const mkLive = async (channel: string, type: string, status: string, kotStatus: string | null, minsAgo: number, tableIx?: number) => {
      const lines = [pickItem(), pickItem(), pickItem()].map((it) => ({ it, qty: 1 + Math.floor(R() * 2) }))
      const t = computeTotals(lines.map((l) => ({ price_paise: l.it.price_paise, qty: l.qty, tax_rate: Number(l.it.tax_rate) })), { type: type as any, delivery_fee_paise: type === 'delivery' ? 3900 : 0 })
      const at = new Date(Date.now() - minsAgo * 60000).toISOString()
      const num = (await q.one<any>('select coalesce(max(number),0)::int + 1 as n from orders where outlet_id = $1 and business_day = current_date', [o0.id]))!.n
      const tb = tableIx != null ? tables[o0.id][tableIx] : null
      const od = await q.one<any>('insert into orders (org_id, outlet_id, number, channel, type, status, table_id, customer_id, guests, subtotal_paise, discount_paise, service_paise, packing_paise, delivery_fee_paise, tax_paise, round_off_paise, total_paise, created_at, delivery_address) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19) returning id', [org, o0.id, num, channel, type, status, tb?.id ?? null, pick(customers).id, type === 'dine_in' ? 3 : null, t.subtotal, t.discount, t.service, t.packing, t.delivery_fee, t.tax, t.round_off, t.total, at, type === 'delivery' ? JSON.stringify({ line1: '14 Elgin Road, Kolkata', pincode: '700020' }) : null])
      const byStation = new Map<string, any[]>()
      for (const l of lines) { const ins = await q.one<any>('insert into order_items (order_id, item_id, name, station, qty, price_paise, cost_paise, tax_rate) values ($1,$2,$3,$4,$5,$6,$7,$8) returning id', [od.id, l.it.id, l.it.name, l.it.station, l.qty, l.it.price_paise, l.it.cost_paise, l.it.tax_rate]); byStation.set(l.it.station, [...(byStation.get(l.it.station) ?? []), ins.id]) }
      if (kotStatus) for (const [st, ids] of byStation) { const k = await q.one<any>('insert into kots (org_id, outlet_id, order_id, number, station, status, created_at) values ($1,$2,$3,$4,$5,$6,$7) returning id', [org, o0.id, od.id, ++counter, st, kotStatus, at]); await q.query('update order_items set kot_id = $1 where id = any($2::uuid[])', [k.id, ids]) }
      if (tb) await q.query("update dining_tables set status = 'seated' where id = $1", [tb.id])
      return od.id as string
    }
    for (const [oi, ox] of outlets.entries()) {
      o0 = ox
      await mkLive('pos', 'dine_in', 'preparing', 'cooking', 9, 0); await mkLive('pos', 'dine_in', 'preparing', 'new', 2, 1); await mkLive('qr', 'dine_in', 'ready', 'ready', 16, 2)
      await mkLive('swiggy', 'delivery', 'preparing', 'cooking', 12); await mkLive('app', 'delivery', 'placed', null, 1); await mkLive('zomato', 'delivery', 'placed', null, 4)
      const done = await mkLive('app', 'delivery', 'completed', 'served', 70); await q.query("update orders set paid_paise = total_paise, closed_at = now() where id = $1", [done])
      if (oi === 0) await q.query("insert into refunds (org_id, order_id, amount_paise, reason) values ($1,$2,24900,'Cold food on arrival')", [org, done])
    }
    o0 = outlets[0]
    for (const [name, party, hour, notes] of [['Mukherjee family', 6, 19.5, 'Anniversary, wants a cake'], ['Rohit & friends', 4, 20, null], ['Corporate dinner (Infosys)', 12, 20.25, 'Private dining, set menu'], ['Dr. Paul', 2, 21, 'Window table'], ['Sen birthday', 8, 21.5, null]] as [string, number, number, string | null][]) {
      const at = new Date(); at.setUTCHours(Math.floor(hour) - 6, ((hour % 1) * 60 + 30) % 60, 0, 0)
      await q.query("insert into reservations (org_id, outlet_id, table_id, customer_name, phone, party, at, status, notes) values ($1,$2,$3,$4,$5,$6,$7,'booked',$8)", [org, o0.id, pick(tables[o0.id]).id, name, '+919830012345', party, at.toISOString(), notes])
    }

    // supply, finance, people
    const po = await q.one<any>("insert into purchase_orders (org_id, outlet_id, vendor_id, status, total_paise, expected_on, received_at, created_by) values ($1,$2,$3,'received',1840000, current_date - 2, now() - interval '2 days', $4) returning id", [org, o0.id, vend[0].id, staff.owner.id])
    await q.query('insert into purchase_order_lines (po_id, ingredient_id, qty, unit_cost_paise, received_qty) values ($1,$2,40,22000,40), ($1,$3,12,72000,11)', [po.id, ing['Chicken'].id, ing['Mutton'].id])
    for (const [cat, amt, via, ago] of [['Rent', 18500000, 'bank', 6], ['Gas & fuel', 1240000, 'cash', 3], ['Salaries', 36500000, 'bank', 5], ['Marketing', 2100000, 'upi', 9], ['Repairs', 380000, 'cash', 2], ['Electricity', 1620000, 'bank', 12], ['Cleaning & consumables', 540000, 'cash', 1]] as any[])
      await q.query("insert into expenses (org_id, outlet_id, category, amount_paise, paid_via, incurred_on) values ($1,$2,$3,$4,$5, current_date - $6::int)", [org, o0.id, cat, amt, via, ago])
    for (const [it, qty, why] of [['Vegetables', 4.5, 'prep'], ['Onion-tomato base', 6, 'spoilage'], ['Prawns', 0.8, 'expired']] as any[])
      await q.query("insert into stock_moves (org_id, outlet_id, ingredient_id, qty_delta, reason, note) values ($1,$2,$3,$4,'wastage',$5)", [org, o0.id, ing[it].id, -qty, why])
    if (demo) for (let d = 0; d < 14; d++) for (const role of ['manager', 'cashier', 'captain', 'chef']) await q.query("insert into attendance (org_id, user_id, outlet_id, day, clock_in, clock_out, status) values ($1,$2,$3,current_date - $4::int, now() - ($4::int || ' days')::interval - interval '8 hours', now() - ($4::int || ' days')::interval, $5)", [org, staff[role].id, o0.id, d, d % 6 === 3 && role === 'captain' ? 'late' : 'present'])
    await q.query("insert into campaigns (org_id, name, channel, segment, template, status, sent, converted, revenue_paise) values ($1,'Win-back: 45+ days','whatsapp','Lapsed','We miss you! 20% off your next order','sent',312,41,3280000), ($1,'Weekend biryani','whatsapp','Active','Biryani Saturday','scheduled',0,0,0)", [org])
    for (const rows of [[riders[0].id, 0]]) void rows
  })
  console.log('Seeded Apna Dhaba demo business.')
}

if (process.argv[1] && process.argv[1].endsWith('seed.ts')) {
  const db = await createDb(); await seed(db); await db.close()
}
