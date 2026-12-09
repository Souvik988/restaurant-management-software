import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import bcrypt from 'bcryptjs'
import { crud, paise, uuid } from '../lib/crud.js'
import { conflict, forbidden, notFound } from '../lib/errors.js'
import { roles } from '../lib/permissions.js'
import { audit } from '../lib/audit.js'

const safe = 'id, org_id, name, email, phone, role, outlet_ids, salary_paise, is_active, last_login_at, created_at'

export default async function (app: FastifyInstance) {
  const db = app.db
  const read = app.guard('staff:read'), write = app.guard('staff:write')
  const roleEnum = z.enum(roles as [string, ...string[]])

  app.get('/api/staff', { preHandler: read }, async (req) => ({ data: await db.query(`select ${safe} from users where org_id = $1 order by name`, [req.user.org]) }))
  app.post('/api/staff', { preHandler: write }, async (req, reply) => {
    const b = z.object({ name: z.string().min(2).max(80), email: z.string().email(), phone: z.string().max(20).optional(), role: roleEnum, outlet_ids: z.array(uuid).default([]), salary_paise: paise.default(0), password: z.string().min(10).max(100), pin: z.string().regex(/^\d{4,6}$/).optional() }).parse(req.body)
    if (b.role === 'owner' && req.user.role !== 'owner') throw forbidden('Only an owner can create another owner')
    const u = await db.one(`insert into users (org_id, name, email, phone, role, outlet_ids, salary_paise, password_hash, pin_hash) values ($1,$2,$3,$4,$5,$6,$7,$8,$9) returning ${safe}`,
      [req.user.org, b.name, b.email, b.phone ?? null, b.role, b.outlet_ids, b.salary_paise, await bcrypt.hash(b.password, 11), b.pin ? await bcrypt.hash(b.pin, 10) : null])
    await audit(db, req, 'staff.create', 'users', (u as any).id, { role: b.role })
    reply.code(201); return u
  })
  app.patch('/api/staff/:id', { preHandler: write }, async (req) => {
    const id = (req.params as any).id
    const b = z.object({ name: z.string().min(2).max(80), phone: z.string().max(20).nullable(), role: roleEnum, outlet_ids: z.array(uuid), salary_paise: paise, is_active: z.boolean(), pin: z.string().regex(/^\d{4,6}$/) }).partial().strict().parse(req.body)
    const target = await db.one<any>('select role from users where id = $1 and org_id = $2', [id, req.user.org])
    if (!target) throw notFound('Staff member')
    if ((target.role === 'owner' || b.role === 'owner') && req.user.role !== 'owner') throw forbidden('Only an owner can change owners')
    if (b.is_active === false && id === req.user.sub) throw conflict('You cannot deactivate yourself')
    const set: string[] = []; const p: unknown[] = [id, req.user.org]
    for (const [k, v] of Object.entries(b)) { if (k === 'pin') { p.push(await bcrypt.hash(v as string, 10)); set.push(`pin_hash = $${p.length}`) } else { p.push(v); set.push(`${k} = $${p.length}`) } }
    if (!set.length) return db.one(`select ${safe} from users where id = $1 and org_id = $2`, p)
    const u = await db.one(`update users set ${set.join(', ')} where id = $1 and org_id = $2 returning ${safe}`, p)
    if (b.is_active === false) await db.query('update refresh_tokens set revoked = true where user_id = $1', [id])
    await audit(db, req, 'staff.update', 'users', id, { fields: Object.keys(b) })
    return u
  })

  /* ───── attendance ───── */
  app.post('/api/attendance/clock', { preHandler: app.authn }, async (req) => {
    const b = z.object({ action: z.enum(['in', 'out']), outlet_id: uuid.optional() }).parse(req.body)
    const uid = req.user.sub
    if (b.action === 'in') {
      const hhmm = new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' })
      const late = hhmm > '11:15'
      const r = await db.one("insert into attendance (org_id, user_id, outlet_id, day, clock_in, status) values ($1,$2,$3,(now() at time zone 'Asia/Kolkata')::date,now(),$4) on conflict (user_id, day) do nothing returning *", [req.user.org, uid, b.outlet_id ?? null, late ? 'late' : 'present'])
      if (!r) throw conflict('You already clocked in today')
      return r
    }
    const r = await db.one("update attendance set clock_out = now() where user_id = $1 and day = (now() at time zone 'Asia/Kolkata')::date and clock_out is null returning *", [uid])
    if (!r) throw conflict('Clock in first')
    return r
  })
  app.get('/api/attendance', { preHandler: read }, async (req) => {
    const q = z.object({ day: z.string().date().optional(), user_id: uuid.optional() }).parse(req.query)
    const rows = await db.query(`select a.*, u.name, u.role from attendance a join users u on u.id = a.user_id where a.org_id = $1 and ($2::date is null or a.day = $2) and ($3::uuid is null or a.user_id = $3) order by a.day desc, u.name limit 500`, [req.user.org, q.day ?? null, q.user_id ?? null])
    return { data: rows }
  })

  // Monthly payroll from attendance and base salary
  app.get('/api/payroll', { preHandler: app.guard('staff:read') }, async (req) => {
    const month = z.object({ month: z.string().regex(/^\d{4}-\d{2}$/).default(new Date().toISOString().slice(0, 7)) }).parse(req.query).month
    const rows = await db.query<any>(
      `select u.id, u.name, u.role, u.salary_paise,
              count(a.*) filter (where a.status in ('present','late'))::int as days_present, count(a.*) filter (where a.status = 'late')::int as days_late,
              count(a.*) filter (where a.status = 'absent')::int as days_absent,
              coalesce(round(sum(extract(epoch from (a.clock_out - a.clock_in)) / 3600) filter (where a.clock_out is not null))::int, 0) as hours
         from users u left join attendance a on a.user_id = u.id and to_char(a.day, 'YYYY-MM') = $2
        where u.org_id = $1 and u.is_active group by u.id order by u.name`, [req.user.org, month])
    return { month, data: rows.map((r) => { const deduction = Math.round((r.salary_paise / 30) * r.days_absent); return { ...r, deduction_paise: deduction, net_paise: r.salary_paise - deduction } }) }
  })
}
