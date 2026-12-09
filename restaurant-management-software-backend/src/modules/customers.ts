import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { crud, optStr, paise, str, uuid } from '../lib/crud.js'
import { notFound } from '../lib/errors.js'
import { walletTx } from '../lib/orders.js'
import { audit } from '../lib/audit.js'

export default async function (app: FastifyInstance) {
  const db = app.db
  const phone = z.string().regex(/^\+?\d{8,15}$/, 'Enter a valid phone number')

  crud(app, { path: 'customers', table: 'customers', perm: 'customers', filters: ['tags'], search: ['name', 'phone', 'email'], cols: {
    name: str, phone, email: z.string().email().nullish(), birthday: z.string().date().nullish(), tags: z.array(z.string().max(30)).max(20), notes: optStr,
  } })
  crud(app, { path: 'coupons', table: 'coupons', perm: 'growth', filters: ['is_active', 'type'], search: ['code', 'description'], cols: {
    code: z.string().min(3).max(20).transform((s) => s.toUpperCase()), description: optStr, type: z.enum(['percent', 'flat', 'free_delivery']), value: z.number().int().min(0).max(1_000_000),
    min_order_paise: paise, max_discount_paise: paise.nullish(), valid_from: z.string().datetime({ offset: true }).nullish(), valid_to: z.string().datetime({ offset: true }).nullish(),
    usage_limit: z.number().int().min(1).nullish(), per_customer_limit: z.number().int().min(1).nullish(), first_time_only: z.boolean(), channels: z.array(z.string()).max(9), is_active: z.boolean(),
  } })
  crud(app, { path: 'campaigns', table: 'campaigns', perm: 'growth', filters: ['status', 'channel'], search: ['name'], cols: {
    name: str, channel: z.enum(['whatsapp', 'sms', 'email', 'push']), segment: optStr, template: optStr, status: z.enum(['draft', 'scheduled', 'sent']), scheduled_at: z.string().datetime({ offset: true }).nullish(),
  } })
  crud(app, { path: 'reviews', table: 'reviews', perm: 'customers', filters: ['source', 'rating'], search: ['comment'], cols: {
    order_id: uuid.nullish(), customer_id: uuid.nullish(), rating: z.number().int().min(1).max(5), comment: optStr, source: z.string().max(20), reply: optStr,
  } })

  // Full customer profile: orders, wallet and favourite dishes (CRM "customer activity")
  app.get('/api/customers/:id/profile', { preHandler: app.guard('customers:read') }, async (req) => {
    const id = (req.params as any).id
    const c = await db.one<any>('select * from customers where id = $1 and org_id = $2', [id, req.user.org])
    if (!c) throw notFound('Customer')
    const [orders, wallet, fav] = await Promise.all([
      db.query('select id, number, channel, type, status, total_paise, created_at from orders where customer_id = $1 order by created_at desc limit 20', [id]),
      db.query('select * from wallet_tx where customer_id = $1 order by created_at desc limit 20', [id]),
      db.query('select i.name, sum(i.qty)::int as qty from order_items i join orders o on o.id = i.order_id where o.customer_id = $1 and not i.voided group by i.name order by qty desc limit 5', [id]),
    ])
    const days = c.last_order_at ? Math.floor((Date.now() - new Date(c.last_order_at).getTime()) / 86400000) : null
    const segment = c.visits === 0 ? 'New' : days !== null && days > 45 ? 'Lapsed' : c.visits >= 10 ? 'Regular' : c.spend_paise > 2_000_000 ? 'High value' : 'Active'
    return { ...c, segment, days_since_last_order: days, avg_order_paise: c.visits ? Math.round(Number(c.spend_paise) / c.visits) : 0, orders, wallet, favourites: fav }
  })

  // Wallet: top-up, credit, debit with a reason
  app.post('/api/customers/:id/wallet', { preHandler: app.guard('growth:write') }, async (req, reply) => {
    const id = (req.params as any).id
    const b = z.object({ amount_paise: z.number().int().refine((n) => n !== 0, 'Amount cannot be zero').refine((n) => Math.abs(n) <= 5_000_000, 'Too large'), kind: z.enum(['credit', 'debit', 'refund', 'reward']).default('credit'), note: z.string().min(2).max(200) }).parse(req.body)
    const amt = b.kind === 'debit' ? -Math.abs(b.amount_paise) : Math.abs(b.amount_paise)
    const tx = await db.tx((q) => walletTx(q, req.user.org, id, amt, b.kind, b.note, undefined, req.user.sub))
    await audit(db, req, 'wallet.adjust', 'customers', id, { amount_paise: amt, note: b.note })
    reply.code(201); return tx
  })
  app.get('/api/wallet', { preHandler: app.guard('growth:read') }, async (req) => {
    const t = await db.one<any>('select coalesce(sum(wallet_paise),0)::bigint as liability, count(*) filter (where wallet_paise > 0)::int as holders from customers where org_id = $1', [req.user.org])
    const tx = await db.query('select w.*, c.name as customer_name from wallet_tx w join customers c on c.id = w.customer_id where w.org_id = $1 order by w.created_at desc limit 100', [req.user.org])
    return { liability_paise: t.liability, holders: t.holders, data: tx }
  })

  // Segments computed live from behaviour
  app.get('/api/customers-segments', { preHandler: app.guard('customers:read') }, async (req) => {
    const rows = await db.query<any>(
      `select
         count(*) filter (where visits = 0)::int as new_guests,
         count(*) filter (where visits between 1 and 9 and last_order_at > now() - interval '45 days')::int as active,
         count(*) filter (where visits >= 10)::int as regulars,
         count(*) filter (where last_order_at < now() - interval '45 days')::int as lapsed,
         count(*) filter (where spend_paise > 2000000)::int as high_value,
         count(*) filter (where extract(month from birthday) = extract(month from now()))::int as birthdays_this_month
       from customers where org_id = $1`, [req.user.org])
    return rows[0]
  })

  // Reviews: reply
  app.post('/api/reviews/:id/reply', { preHandler: app.guard('customers:write') }, async (req) => {
    const b = z.object({ reply: z.string().min(2).max(1000) }).parse(req.body)
    const r = await db.one('update reviews set reply = $3 where id = $1 and org_id = $2 returning *', [(req.params as any).id, req.user.org, b.reply])
    if (!r) throw notFound('Review')
    return r
  })
}
