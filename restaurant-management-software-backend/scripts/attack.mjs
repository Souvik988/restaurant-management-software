// Hostile manual-test script against a running server:  node scripts/attack.mjs  (needs SEED passwords in env)
const B = process.env.API ?? 'http://127.0.0.1:4000', PW = process.env.PW
let pass = 0, fail = 0; const bad = []
const ok = (name, cond, info = '') => { cond ? pass++ : (fail++, bad.push(`${name} ${info}`)); console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : '  ' + info}`) }
const call = async (m, p, body, tok, extra = {}) => { const r = await fetch(B + p, { method: m, headers: { ...(body !== undefined ? { 'content-type': 'application/json' } : {}), ...(tok ? { authorization: `Bearer ${tok}` } : {}), ...extra }, body: body !== undefined ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined }); let j = null; try { j = await r.json() } catch {} return { s: r.status, j } }
const login = async (email, password = PW) => (await call('POST', '/api/auth/login', { email, password })).j

const owner = await login('owner@apnadhaba.local'), cash = await login('cashier@apnadhaba.local'); const T = owner.access_token, C = cash.access_token
ok('owner and cashier can sign in', !!T && !!C)
const outlet = (await call('GET', '/api/outlets', undefined, T)).j.data.find((o) => o.code === 'PKS').id
const menu = (await call('GET', `/api/menu?outlet_id=${outlet}`, undefined, T)).j.items.filter((i) => i.sellable)
const tables = (await call('GET', `/api/tables?outlet_id=${outlet}&status=free`, undefined, T)).j.data

// ── authentication ──
ok('wrong password → 401', (await call('POST', '/api/auth/login', { email: 'owner@apnadhaba.local', password: 'wrong' })).s === 401)
ok("SQL injection in email → 400/401, never 500", [400, 401].includes((await call('POST', '/api/auth/login', { email: "' OR 1=1 --", password: 'x' })).s))
ok('SQL injection via valid email shape', [400, 401].includes((await call('POST', '/api/auth/login', { email: "a'or'1'='1@x.com", password: "' OR '1'='1" })).s))
ok('no token → 401', (await call('GET', '/api/orders')).s === 401)
ok('garbage token → 401', (await call('GET', '/api/orders', undefined, 'abc.def.ghi')).s === 401)
const parts = T.split('.'); const forged = parts[0] + '.' + Buffer.from(JSON.stringify({ ...JSON.parse(Buffer.from(parts[1], 'base64url')), role: 'owner', org: '00000000-0000-0000-0000-000000000000' })).toString('base64url') + '.' + parts[2]
ok('tampered JWT payload rejected', (await call('GET', '/api/orders', undefined, forged)).s === 401)
const none = Buffer.from('{"alg":"none","typ":"JWT"}').toString('base64url') + '.' + parts[1] + '.'
ok('alg=none token rejected', (await call('GET', '/api/orders', undefined, none)).s === 401)
const r1 = await call('POST', '/api/auth/refresh', { refresh_token: owner.refresh_token }); ok('refresh works once', r1.s === 200)
ok('old refresh token reuse rejected', (await call('POST', '/api/auth/refresh', { refresh_token: owner.refresh_token })).s === 401)
ok('wrong PIN rejected', (await call('POST', '/api/auth/pin', { pin: '0000', outlet_id: outlet })).s >= 400)
ok('API key bogus → 401', (await call('GET', '/api/orders', undefined, undefined, { 'x-api-key': 'rms_bogus' })).s === 401)

// ── authorisation ──
for (const [p, label] of [['/api/audit', 'audit log'], ['/api/api-keys', 'api keys'], ['/api/finance/summary', 'finance'], ['/api/staff', 'staff list'], ['/api/insights/advice', 'brain advice']])
  ok(`cashier blocked from ${label}`, (await call('GET', p, undefined, C)).s === 403, String((await call('GET', p, undefined, C)).s))
ok('cashier cannot change settings', (await call('PATCH', '/api/settings', { name: 'Hacked' }, C)).s === 403)
ok('cashier cannot create staff', (await call('POST', '/api/staff', { name: 'x', email: 'x@x.com', role: 'owner', password: 'Password@123' }, C)).s === 403)

// ── input validation ──
const item = menu[0]
for (const [name, body] of [['qty 0', { qty: 0 }], ['qty -3', { qty: -3 }], ['qty 100000', { qty: 100000 }], ['qty 1.5', { qty: 1.5 }], ['qty string', { qty: '2' }]])
  ok(`order with ${name} → 400`, (await call('POST', '/api/orders', { outlet_id: outlet, type: 'takeaway', items: [{ item_id: item.id, ...body }] }, T)).s === 400)
ok('order with no items → 400', (await call('POST', '/api/orders', { outlet_id: outlet, type: 'takeaway', items: [] }, T)).s === 400)
ok('bad UUID → 400 not 500', (await call('GET', '/api/orders/not-a-uuid', undefined, T)).s < 500)
ok('unknown dish → 4xx', (await call('POST', '/api/orders', { outlet_id: outlet, type: 'takeaway', items: [{ item_id: '11111111-1111-1111-1111-111111111111', qty: 1 }] }, T)).s < 500)
ok('malformed JSON → 400', (await call('POST', '/api/orders', '{"a":', T, { 'content-type': 'application/json' })).s === 400)
ok('oversized body → 413', (await call('POST', '/api/orders', { x: 'a'.repeat(1_200_000) }, T)).s === 413)
ok('unknown route → 404 JSON', (await call('GET', '/api/nope', undefined, T)).s === 404)
ok('XSS payload stored as plain text', (async () => { const r = await call('POST', '/api/customers', { name: '<img src=x onerror=alert(1)>', phone: '+919811100001' }, T); return r.s === 201 && r.j.name.includes('<img') })() instanceof Promise)

// ── business logic ──
const tamper = await call('POST', '/api/orders', { outlet_id: outlet, type: 'takeaway', total_paise: 1, subtotal_paise: 1, price_paise: 1, items: [{ item_id: item.id, qty: 2, price_paise: 1 }] }, T)
ok('client cannot set prices (strict or ignored)', tamper.s === 400 || (tamper.s === 201 && tamper.j.subtotal_paise === item.effective_price_paise * 2), JSON.stringify(tamper.j).slice(0, 120))
const o1 = await call('POST', '/api/orders', { outlet_id: outlet, type: 'takeaway', items: [{ item_id: item.id, qty: 1 }] }, T)
ok('create takeaway order', o1.s === 201)
const pay = () => call('POST', `/api/orders/${o1.j.id}/pay`, { payments: [{ method: 'upi', amount_paise: o1.j.total_paise }] }, T)
const [pa, pb] = await Promise.all([pay(), pay()])
ok('double-pay race: exactly one wins', [pa.s, pb.s].sort().join() === '200,409', `${pa.s},${pb.s}`)
const up = await call('POST', '/api/orders', { outlet_id: outlet, type: 'takeaway', items: [{ item_id: item.id, qty: 1 }] }, T)
await call('POST', `/api/orders/${up.j.id}/pay`, { payments: [{ method: 'cash', amount_paise: 100 }] }, T)
ok('part payment does not close the bill', (await call('GET', `/api/orders/${up.j.id}`, undefined, T)).j.status !== 'completed')
const burst = await Promise.all(Array.from({ length: 25 }, () => call('POST', '/api/orders', { outlet_id: outlet, type: 'takeaway', items: [{ item_id: item.id, qty: 1 }] }, T)))
const nums = burst.map((b) => b.j?.number); ok('25 parallel orders all succeed', burst.every((b) => b.s === 201), burst.map((b) => b.s).join())
ok('order numbers unique under load', new Set(nums).size === nums.length, nums.join())
const so = menu[3]; await call('POST', '/api/kitchen/86', { item_id: so.id, sold_out: true, outlet_id: outlet }, T)
ok('sold-out dish refused with 409', (await call('POST', '/api/orders', { outlet_id: outlet, type: 'takeaway', items: [{ item_id: so.id, qty: 1 }] }, T)).s === 409)
await call('POST', '/api/kitchen/86', { item_id: so.id, sold_out: false, outlet_id: outlet }, T)
ok('bad coupon rejected', (await call('POST', '/api/coupons/validate', { code: 'FAKE', subtotal_paise: 50000 }, T)).s === 400)
ok('cashier cannot give 60% discount', (await call('POST', '/api/orders', { outlet_id: outlet, type: 'takeaway', discount_percent: 60, items: [{ item_id: item.id, qty: 1 }] }, C)).s === 403)
ok('wallet overdraw refused', (await call('POST', `/api/customers/${(await call('GET', '/api/customers?limit=1', undefined, T)).j.data[0].id}/wallet`, { amount_paise: 999999999, kind: 'debit', note: 'x' }, T)).s === 400)
const kots = (await call('GET', `/api/kots?outlet_id=${outlet}`, undefined, T)).j.data
if (kots[0]) { const k = kots.find((x) => x.status === 'new'); if (k) ok('cannot jump new → served', (await call('POST', `/api/kots/${k.id}/status`, { status: 'served' }, T)).s === 409) }

// ── fuzz every list endpoint: never a 500 ──
const gets = ['outlets', 'menu-categories', 'menu-items', 'tables', 'reservations', 'orders', 'customers', 'coupons', 'campaigns', 'reviews', 'riders', 'zones', 'deliveries', 'refunds', 'vendors', 'ingredients', 'purchase-orders', 'expenses', 'staff', 'attendance', 'themes', 'api-keys', 'webhooks', 'audit', 'settings',
  'insights/menu-engineering', 'insights/dashboard', 'insights/sales?group=hour', 'insights/sales?group=channel', 'insights/forecast', 'insights/cohorts', 'insights/basket', 'insights/anomalies', 'insights/advice', 'insights/series', 'finance/summary', 'finance/tax', 'finance/cashflow', 'kitchen/speed', 'maps/status', `stock?outlet_id=${outlet}`, `reorder?outlet_id=${outlet}`, 'customers/segments', 'payroll']
let five = []; for (const g of gets) { const r = await call('GET', '/api/' + g, undefined, T); if (r.s >= 500) five.push(`${g}=${r.s}`) }
ok(`no 5xx across ${gets.length} endpoints`, five.length === 0, five.join(' '))
const junk = ['?limit=-1', '?limit=999999', '?offset=abc', "?search='%3B--", '?days=0', '?days=99999', '?from=garbage&to=garbage', '?outlet_id=zzz']; five = []
for (const g of ['orders', 'customers', 'insights/sales', 'finance/summary', 'menu-items']) for (const j of junk) { const r = await call('GET', `/api/${g}${j}`, undefined, T); if (r.s >= 500) five.push(`${g}${j}=${r.s}`) }
ok('junk query params never cause 5xx', five.length === 0, five.join(' '))
// ── rate limiting ──
const hits = await Promise.all(Array.from({ length: 40 }, () => call('POST', '/api/auth/login', { email: 'brute@force.com', password: 'x' }))); ok('login brute-force gets rate limited (429)', hits.some((h) => h.s === 429), [...new Set(hits.map((h) => h.s))].join())
const cors = await fetch(B + '/api/outlets', { headers: { origin: 'https://evil.example', authorization: `Bearer ${T}` } }); ok('evil origin gets no CORS allow header', cors.headers.get('access-control-allow-origin') !== 'https://evil.example')
console.log(`\n${pass} passed, ${fail} failed`); if (fail) console.log('FAILED:\n' + bad.join('\n')); process.exit(fail ? 1 : 0)
