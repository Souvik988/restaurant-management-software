import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { uuid } from '../lib/crud.js'
import { engine } from '../lib/engine.js'

const win = z.object({ outlet_id: uuid.optional(), days: z.coerce.number().int().min(1).max(365).default(30) })

export default async function (app: FastifyInstance) {
  const db = app.db
  const read = app.guard('insights:read')

  // Menu engineering from real sales
  const menuRows = async (org: string, days: number, outlet?: string) => {
    const rows = await db.query<any>(
      `select i.id, i.name, c.name as category, i.price_paise as price, i.cost_paise as cost, coalesce(s.sold,0)::int as sold
         from menu_items i left join menu_categories c on c.id = i.category_id
         left join (select oi.item_id, sum(oi.qty) as sold from order_items oi join orders o on o.id = oi.order_id
                     where o.org_id = $1 and o.status = 'completed' and not oi.voided and o.created_at > now() - ($2 || ' days')::interval and ($3::uuid is null or o.outlet_id = $3) group by oi.item_id) s on s.item_id = i.id
        where i.org_id = $1 order by i.name`, [org, String(days), outlet ?? null])
    return engine.menuEngineering(rows)
  }
  app.get('/api/insights/menu-engineering', { preHandler: read }, async (req) => { const q = win.parse(req.query); return { days: q.days, ...(await menuRows(req.user.org, q.days, q.outlet_id)) } })

  // The command-centre numbers: today vs the same weekday last week
  app.get('/api/insights/dashboard', { preHandler: read }, async (req) => {
    const outlet = z.object({ outlet_id: uuid.optional() }).parse(req.query).outlet_id ?? null
    const org = req.user.org
    const day = async (offset: number) => db.one<any>(
      `select count(*)::int as orders, coalesce(sum(subtotal_paise - discount_paise),0)::bigint as net, coalesce(sum(discount_paise),0)::bigint as discount,
              count(*) filter (where channel in ('app','website','swiggy','zomato','ondc','magicpin'))::int as online_orders,
              coalesce((select sum(i.cost_paise * i.qty) from order_items i join orders o2 on o2.id = i.order_id where o2.org_id = $1 and o2.status = 'completed' and o2.business_day = current_date - $2::int and ($3::uuid is null or o2.outlet_id = $3) and not i.voided),0)::bigint as cogs
         from orders where org_id = $1 and status = 'completed' and business_day = current_date - $2::int and ($3::uuid is null or outlet_id = $3)`, [org, offset, outlet])
    const [today, last] = await Promise.all([day(0), day(7)])
    const hourly = await db.query(`select h.hr::int as hour,
        coalesce(sum(o.total_paise) filter (where o.business_day = current_date),0)::bigint as today_paise,
        coalesce(sum(o.total_paise) filter (where o.business_day = current_date - 7),0)::bigint as last_week_paise
      from generate_series(0,23) as h(hr) left join orders o on extract(hour from o.created_at at time zone 'Asia/Kolkata') = h.hr and o.org_id = $1 and o.status = 'completed' and ($2::uuid is null or o.outlet_id = $2)
      group by h.hr order by h.hr`, [org, outlet])
    const [live, tables, low, pending, late] = await Promise.all([
      db.query("select status, count(*)::int as n from orders where org_id = $1 and status not in ('completed','cancelled') and ($2::uuid is null or outlet_id = $2) group by status", [org, outlet]),
      db.one<any>("select count(*) filter (where status <> 'free')::int as busy, count(*)::int as total from dining_tables where org_id = $1 and ($2::uuid is null or outlet_id = $2)", [org, outlet]),
      db.one<any>('select count(*)::int as n from stock s join ingredients g on g.id = s.ingredient_id where g.org_id = $1 and s.qty < g.par_level and ($2::uuid is null or s.outlet_id = $2)', [org, outlet]),
      db.one<any>("select count(*)::int as n from orders where org_id = $1 and status = 'placed'", [org]),
      db.one<any>("select count(*)::int as n from kots where org_id = $1 and status in ('new','cooking') and created_at < now() - interval '18 minutes' and ($2::uuid is null or outlet_id = $2)", [org, outlet]),
    ])
    const pct = (a: number, b: number) => (b ? Math.round(((a - b) / b) * 1000) / 10 : null)
    const mk = (d: any) => ({ orders: d.orders, net_sales_paise: d.net, avg_order_paise: d.orders ? Math.round(Number(d.net) / d.orders) : 0, discount_paise: d.discount, food_cost_pct: d.net ? Math.round((Number(d.cogs) / Number(d.net)) * 1000) / 10 : 0, online_share_pct: d.orders ? Math.round((d.online_orders / d.orders) * 1000) / 10 : 0 })
    const t = mk(today), l = mk(last)
    return { today: t, last_week: l, change_pct: { sales: pct(Number(t.net_sales_paise), Number(l.net_sales_paise)), orders: pct(t.orders, l.orders), avg_order: pct(t.avg_order_paise, l.avg_order_paise) },
      hourly, live_orders: live, tables_busy: tables.busy, tables_total: tables.total, low_stock_items: low.n, online_pending_accept: pending.n, late_tickets: late.n }
  })

  app.get('/api/insights/sales', { preHandler: read }, async (req) => {
    const q = win.extend({ group: z.enum(['day', 'hour', 'weekday', 'channel', 'category', 'item', 'type']).default('day') }).parse(req.query)
    const exprs: Record<string, [string, string]> = {
      day: ['o.business_day::text', ''], hour: ["extract(hour from o.created_at at time zone 'Asia/Kolkata')::int::text", ''], weekday: ["to_char(o.business_day, 'Dy')", ''],
      channel: ['o.channel', ''], type: ['o.type', ''], category: ["coalesce(c.name,'Uncategorised')", 'left join menu_items mi on mi.id = i.item_id left join menu_categories c on c.id = mi.category_id'], item: ['i.name', ''],
    }
    const [g, join] = exprs[q.group]
    const lineLevel = q.group === 'category' || q.group === 'item'
    const sql = lineLevel
      ? `select ${g} as k, sum(i.qty)::int as units, sum(i.price_paise * i.qty)::bigint as revenue_paise from order_items i join orders o on o.id = i.order_id ${join} where o.org_id = $1 and o.status = 'completed' and not i.voided and o.created_at > now() - ($2 || ' days')::interval and ($3::uuid is null or o.outlet_id = $3) group by 1 order by revenue_paise desc limit 100`
      : `select ${g} as k, count(*)::int as orders, sum(o.total_paise)::bigint as revenue_paise from orders o where o.org_id = $1 and o.status = 'completed' and o.created_at > now() - ($2 || ' days')::interval and ($3::uuid is null or o.outlet_id = $3) group by 1 order by ${q.group === 'day' || q.group === 'hour' ? '1' : 'revenue_paise desc'}`
    return { group: q.group, days: q.days, data: await db.query(sql, [req.user.org, String(q.days), q.outlet_id ?? null]) }
  })

  // Expected sales per weekday from history (simple, explainable)
  app.get('/api/insights/forecast', { preHandler: read }, async (req) => {
    const days = await db.query<any>("select business_day::text as day, extract(dow from business_day)::int as dow, sum(total_paise)::float as value from orders where org_id = $1 and status = 'completed' and business_day > current_date - 70 group by business_day order by business_day", [req.user.org])
    const tomorrow = new Date(Date.now() + 86400000)
    const f = await engine.forecast(days.map((d) => ({ dow: d.dow, value: d.value })), tomorrow.getUTCDay(), 7)
    if (f) return { engine: 'rust', trend_pct_per_week: f.trend_pct_per_week, data: f.points.map((p, i) => ({ date: new Date(Date.now() + (i + 1) * 86400000).toISOString().slice(0, 10), expected_paise: p.expected, low_paise: p.low, high_paise: p.high, confidence: p.confidence })) }
    const byDow = new Map<number, number[]>(); for (const d of days) byDow.set(d.dow, [...(byDow.get(d.dow) ?? []), d.value])
    return { engine: 'ts', data: Array.from({ length: 7 }, (_, i) => { const d = new Date(Date.now() + (i + 1) * 86400000); const v = byDow.get(d.getUTCDay()) ?? []; const avg = v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : 0; return { date: d.toISOString().slice(0, 10), expected_paise: avg, confidence: v.length ? Math.min(95, 50 + v.length * 8) : 0 } }) }
  })
  /* One call that feeds every chart on the dashboard: daily trend, hourly mix by order type, per-outlet scoreboard. */
  app.get('/api/insights/series', { preHandler: read }, async (req) => {
    const q = win.parse(req.query)
    const org = req.user.org, outlet = q.outlet_id ?? null
    const [daily, hourly, outlets] = await Promise.all([
      db.query(`select o.business_day::text as day, count(*)::int as orders, sum(o.total_paise)::bigint as sales_paise,
                  coalesce(sum(c.cogs),0)::bigint as cogs_paise, coalesce(sum(o.total_paise) filter (where o.channel in ('swiggy','zomato','app','website','ondc','magicpin')),0)::bigint as online_paise
                  from orders o left join (select order_id, sum(cost_paise * qty) as cogs from order_items where not voided group by order_id) c on c.order_id = o.id
                 where o.org_id = $1 and o.status = 'completed' and o.business_day > current_date - $2::int and ($3::uuid is null or o.outlet_id = $3) group by 1 order by 1`, [org, q.days, outlet]),
      db.query(`select extract(hour from o.created_at at time zone 'Asia/Kolkata')::int as hour,
                  coalesce(sum(o.total_paise) filter (where o.business_day = current_date and o.type = 'dine_in'),0)::bigint as dine_in,
                  coalesce(sum(o.total_paise) filter (where o.business_day = current_date and o.type = 'delivery'),0)::bigint as delivery,
                  coalesce(sum(o.total_paise) filter (where o.business_day = current_date and o.type = 'takeaway'),0)::bigint as takeaway,
                  coalesce(sum(o.total_paise) filter (where o.business_day = current_date - 7),0)::bigint as last_week
                  from orders o where o.org_id = $1 and o.status in ('completed','preparing','ready','served','open') and o.business_day in (current_date, current_date - 7) and ($2::uuid is null or o.outlet_id = $2) group by 1 order by 1`, [org, outlet]),
      db.query(`select ou.id, ou.name, ou.city, coalesce(sum(o.total_paise) filter (where o.status = 'completed'),0)::bigint as sales_paise, count(o.id) filter (where o.status = 'completed')::int as orders,
                  coalesce(sum(o.guests),0)::int as covers, (select round(avg(r.rating)::numeric,1)::float from reviews r join orders ro on ro.id = r.order_id where ro.outlet_id = ou.id) as rating,
                  (select round(100.0 * sum(oi.cost_paise * oi.qty) / nullif(sum(oi.price_paise * oi.qty),0), 1)::float from order_items oi join orders oo on oo.id = oi.order_id where oo.outlet_id = ou.id and oo.business_day = current_date and not oi.voided) as food_cost_pct
                  from outlets ou left join orders o on o.outlet_id = ou.id and o.business_day = current_date where ou.org_id = $1 and ou.is_active group by ou.id order by ou.name`, [org]),
    ])
    return { daily, hourly, outlets }
  })
  app.get('/api/insights/engine', { preHandler: read }, async () => engine.status())

  app.get('/api/insights/cohorts', { preHandler: read }, async (req) => {
    const rows = await db.query(`with f as (select customer_id, date_trunc('month', min(created_at)) as m0 from orders where org_id = $1 and customer_id is not null and status = 'completed' group by 1),
      a as (select distinct o.customer_id, f.m0, ((extract(year from o.created_at) - extract(year from f.m0)) * 12 + extract(month from o.created_at) - extract(month from f.m0))::int as k from orders o join f on f.customer_id = o.customer_id where o.status = 'completed')
      select to_char(m0, 'YYYY-MM') as cohort, k as month_index, count(*)::int as customers from a where k <= 6 group by m0, k order by m0, k`, [req.user.org])
    const out: Record<string, any> = {}
    for (const r of rows as any[]) { (out[r.cohort] ??= { cohort: r.cohort, size: 0, retention: [] })[r.month_index === 0 ? 'size' : 'x'] = r.month_index === 0 ? r.customers : 0; if (r.month_index >= 0) out[r.cohort].retention[r.month_index] = r.customers }
    return { data: Object.values(out).map((c: any) => ({ cohort: c.cohort, size: c.size, retention_pct: c.retention.map((n: number) => (c.size ? Math.round((n / c.size) * 100) : 0)) })) }
  })

  // Dishes ordered together (market-basket lift)
  app.get('/api/insights/basket', { preHandler: read }, async (req) => {
    const q = win.parse(req.query)
    const rows = await db.query(`with b as (select i.order_id, i.item_id from order_items i join orders o on o.id = i.order_id where o.org_id = $1 and o.status = 'completed' and o.created_at > now() - ($2 || ' days')::interval and not i.voided and i.item_id is not null group by 1,2),
      n as (select count(distinct order_id)::float as total from b), s as (select item_id, count(*)::float as c from b group by 1)
      select x.name as a, y.name as b, count(*)::int as together, round((count(*) / (select total from n)) / ((sa.c / (select total from n)) * (sb.c / (select total from n))))::numeric(6,2)::float as lift
        from b b1 join b b2 on b1.order_id = b2.order_id and b1.item_id < b2.item_id
        join menu_items x on x.id = b1.item_id join menu_items y on y.id = b2.item_id join s sa on sa.item_id = b1.item_id join s sb on sb.item_id = b2.item_id
       group by x.name, y.name, sa.c, sb.c having count(*) >= 3 order by together desc limit 20`, [req.user.org, String(q.days)])
    return { data: rows }
  })

  // Things that look wrong: heavy voiding, discounts, slow stations
  app.get('/api/insights/anomalies', { preHandler: read }, async (req) => {
    const org = req.user.org
    const [voids, disc, slow] = await Promise.all([
      db.query<any>("select u.name, count(*)::int as voids from audit_log a join users u on u.id = a.user_id where a.org_id = $1 and a.action = 'order.void_item' and a.created_at > now() - interval '7 days' group by u.name having count(*) >= 5 order by voids desc", [org]),
      db.query<any>("select number, discount_paise, subtotal_paise, round(100.0 * discount_paise / nullif(subtotal_paise,0))::int as pct from orders where org_id = $1 and created_at > now() - interval '7 days' and discount_paise > 0 and discount_paise * 100 / nullif(subtotal_paise,0) >= 20 order by created_at desc limit 10", [org]),
      db.query<any>("select station, round(avg(extract(epoch from (ready_at - created_at))/60)::numeric,1)::float as avg_min from kots where org_id = $1 and ready_at is not null and created_at > now() - interval '3 days' group by station having avg(extract(epoch from (ready_at - created_at))/60) > 15", [org]),
    ])
    return { data: [
      ...voids.map((v) => ({ severity: 'high', title: `${v.name} voided ${v.voids} items this week`, body: 'Repeated voids after kitchen print can hide theft or training gaps.', metric: `${v.voids} voids` })),
      ...disc.map((d) => ({ severity: 'med', title: `Order #${d.number} had a ${d.pct}% discount`, body: 'Large discounts should have a reason and a manager.', metric: `${d.pct}%` })),
      ...slow.map((s) => ({ severity: 'med', title: `${s.station} is averaging ${s.avg_min} minutes`, body: 'Over the 15-minute target for three days.', metric: `${s.avg_min}m` })),
    ] }
  })

  /* ───────── "Brain": what should I do today, ranked by money ───────── */
  app.get('/api/insights/advice', { preHandler: read }, async (req) => {
    const org = req.user.org
    const out: { id: string; tone: 'hot' | 'warn' | 'idea' | 'ok'; title: string; body: string; impact_paise?: number; cta?: string; to?: string }[] = []
    const [low, refunds, pending, lapsed, riders, fc, slow, agg] = await Promise.all([
      db.query<any>('select g.name from stock s join ingredients g on g.id = s.ingredient_id where g.org_id = $1 and s.qty < g.par_level order by s.qty / nullif(g.par_level,0) limit 5', [org]),
      db.one<any>("select count(*)::int as n, coalesce(sum(amount_paise),0)::bigint as v from refunds where org_id = $1 and status = 'pending'", [org]),
      db.one<any>("select count(*)::int as n from orders where org_id = $1 and status = 'placed' and created_at < now() - interval '3 minutes'", [org]),
      db.one<any>("select count(*)::int as n, coalesce(avg(spend_paise / nullif(visits,0)),0)::int as aov from customers where org_id = $1 and visits >= 3 and last_order_at < now() - interval '45 days'", [org]),
      db.one<any>('select coalesce(sum(cash_held_paise),0)::bigint as v, count(*) filter (where cash_held_paise > 0)::int as n from riders where org_id = $1', [org]),
      db.one<any>("select coalesce(sum(i.cost_paise * i.qty),0)::float as cogs, coalesce(sum(i.price_paise * i.qty),0)::float as sales from order_items i join orders o on o.id = i.order_id where o.org_id = $1 and o.status = 'completed' and o.created_at > now() - interval '7 days' and not i.voided", [org]),
      db.query<any>("select station, round(avg(extract(epoch from (ready_at - created_at))/60)::numeric,1)::float as m from kots where org_id = $1 and ready_at is not null and created_at > now() - interval '3 days' group by station having avg(extract(epoch from (ready_at - created_at))/60) > 15", [org]),
      db.one<any>("select coalesce(sum(total_paise) filter (where channel in ('swiggy','zomato')),0)::float as agg, coalesce(sum(total_paise),0)::float as total from orders where org_id = $1 and status = 'completed' and created_at > now() - interval '30 days'", [org]),
    ])
    if (pending.n) out.push({ id: 'pending-online', tone: 'hot', title: `${pending.n} online order${pending.n > 1 ? 's' : ''} waiting to be accepted`, body: 'Unaccepted orders get auto-cancelled by the platform and hurt your rating.', cta: 'Open online orders', to: '/online' })
    if (low.length) out.push({ id: 'low-stock', tone: 'hot', title: `${low.length} ingredient${low.length > 1 ? 's' : ''} below par: ${low.slice(0, 3).map((x: any) => x.name).join(', ')}`, body: 'Reorder before tomorrow’s service so a dish is never 86’d.', cta: 'Reorder now', to: '/inventory/reorder' })
    if (refunds.n) out.push({ id: 'refunds', tone: 'warn', title: `${refunds.n} refund request${refunds.n > 1 ? 's' : ''} need a decision`, body: 'Fast decisions keep guests. Refunding to wallet keeps the money in your business.', impact_paise: refunds.v, cta: 'Review refunds', to: '/refunds' })
    const me = await menuRows(org, 30)
    const plow = me.rows.filter((r) => r.quad === 'Plowhorse' && r.impact_paise > 0).sort((a, b) => b.impact_paise - a.impact_paise)[0]
    if (plow) out.push({ id: 'plowhorse', tone: 'idea', title: `Raise ${plow.name} to ₹${Math.round((plow.new_price ?? plow.price) / 100)}`, body: plow.why, impact_paise: plow.impact_paise, cta: 'Open Menu Intelligence', to: '/menu/engineering' })
    const puzzle = me.rows.filter((r) => r.quad === 'Puzzle').sort((a, b) => b.impact_paise - a.impact_paise)[0]
    if (puzzle) out.push({ id: 'puzzle', tone: 'idea', title: `Push ${puzzle.name}: high margin, low sales`, body: puzzle.why, impact_paise: puzzle.impact_paise, cta: 'See the matrix', to: '/menu/engineering' })
    if (lapsed.n) out.push({ id: 'winback', tone: 'idea', title: `${lapsed.n} regular guests have not ordered in 45+ days`, body: 'A personal WhatsApp offer wins back about one in five.', impact_paise: Math.round(lapsed.n * lapsed.aov * 0.2), cta: 'Start a win-back campaign', to: '/campaigns' })
    const pctFc = fc.sales ? (fc.cogs / fc.sales) * 100 : 0
    if (pctFc > 32) out.push({ id: 'food-cost', tone: 'warn', title: `Food cost is ${pctFc.toFixed(1)}% this week (target 30%)`, body: 'Check recipes against recent supplier prices and look at wastage.', impact_paise: Math.round(fc.sales * ((pctFc - 30) / 100)), cta: 'Check recipes', to: '/menu/recipes' })
    for (const s of slow) out.push({ id: `slow-${s.station}`, tone: 'warn', title: `${s.station} is averaging ${s.m} minutes per ticket`, body: 'Over the 15-minute target. Pre-batch bases before the rush or add a hand at this station.', cta: 'See speed of service', to: '/speed' })
    if (riders.v > 1_000_000) out.push({ id: 'rider-cash', tone: 'warn', title: `₹${Math.round(Number(riders.v) / 100).toLocaleString('en-IN')} cash is with ${riders.n} riders`, body: 'Settle cash at end of shift to avoid loss.', impact_paise: Number(riders.v), cta: 'Settle cash', to: '/riders' })
    if (agg.total && agg.agg / agg.total > 0.3) out.push({ id: 'aggregator', tone: 'idea', title: `${Math.round((agg.agg / agg.total) * 100)}% of sales come through Swiggy and Zomato`, body: 'Commissions take about a quarter of every order. Move regulars to your own app with a first-order offer.', impact_paise: Math.round(agg.agg * 0.04), cta: 'See shop financials', to: '/shop-financials' })
    if (!out.length) out.push({ id: 'all-good', tone: 'ok', title: 'Nothing urgent right now', body: 'Stock, orders and refunds are all in good shape.' })
    const w = { hot: 0, warn: 1, idea: 2, ok: 3 } as const
    out.sort((a, b) => w[a.tone] - w[b.tone] || (b.impact_paise ?? 0) - (a.impact_paise ?? 0))
    return { data: out }
  })
}
