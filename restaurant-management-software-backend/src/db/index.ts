/* One tiny interface over two Postgres drivers:
   - production: node-postgres pool (DATABASE_URL)
   - development/test: PGlite, a real Postgres running in-process (no install needed). */
import { config } from '../config.js'

export interface Queryable { query<T = any>(sql: string, params?: unknown[]): Promise<T[]>; one<T = any>(sql: string, params?: unknown[]): Promise<T | undefined> }
export interface Db extends Queryable { tx<T>(fn: (q: Queryable) => Promise<T>): Promise<T>; close(): Promise<void>; exec(sql: string): Promise<void>; listen(channel: string, cb: (payload: string) => void): Promise<void> }

const wrap = (run: (sql: string, params?: unknown[]) => Promise<any[]>): Queryable => ({
  query: (sql, params) => run(sql, params),
  one: async (sql, params) => (await run(sql, params))[0],
})

export async function createDb(opts: { memory?: boolean } = {}): Promise<Db> {
  if (config.DATABASE_URL && !opts.memory) {
    const { default: pg } = await import('pg')
    pg.types.setTypeParser(20, (v) => Number(v)) // bigint -> number
    pg.types.setTypeParser(1700, (v) => Number(v)) // numeric -> number
    const pool = new pg.Pool({ connectionString: config.DATABASE_URL, max: 10, ssl: process.env.PGSSL === '1' ? { rejectUnauthorized: false } : undefined })
    const base = wrap(async (sql, params) => (await pool.query(sql, params as any[])).rows)
    return {
      ...base,
      exec: async (sql) => { await pool.query(sql) },
      // Dedicated connection for LISTEN; reconnects by itself so real-time survives a database restart.
      listen: async (channel, cb) => {
        const connect = async () => {
          try {
            const c = new pg.Client({ connectionString: config.DATABASE_URL, ssl: process.env.PGSSL === '1' ? { rejectUnauthorized: false } : undefined })
            c.on('notification', (m) => m.payload && cb(m.payload))
            c.on('error', () => { c.end().catch(() => {}); setTimeout(connect, 1500) })
            c.on('end', () => setTimeout(connect, 1500))
            await c.connect(); await c.query(`listen ${channel}`)
          } catch { setTimeout(connect, 1500) }
        }
        await connect()
      },
      tx: async (fn) => {
        const c = await pool.connect()
        try {
          await c.query('begin')
          const r = await fn(wrap(async (sql, params) => (await c.query(sql, params as any[])).rows))
          await c.query('commit'); return r
        } catch (e) { await c.query('rollback'); throw e } finally { c.release() }
      },
      close: () => pool.end(),
    }
  }
  const { PGlite } = await import('@electric-sql/pglite')
  const { mkdirSync } = await import('node:fs')
  const dir = opts.memory || config.NODE_ENV === 'test' ? undefined : '.data/pg'
  if (dir) mkdirSync('.data', { recursive: true })
  const lite = new PGlite(dir, { parsers: { 20: (v: string) => Number(v), 1700: (v: string) => Number(v) } })
  await lite.waitReady
  const norm = (rows: any[]) => rows
  const base = wrap(async (sql, params) => norm((await lite.query(sql, params as any[])).rows))
  return {
    ...base,
    exec: async (sql) => { await lite.exec(sql) },
    listen: async (channel, cb) => { await lite.listen(channel, cb) },
    tx: (fn) => lite.transaction(async (t) => fn(wrap(async (sql, params) => norm((await t.query(sql, params as any[])).rows)))),
    close: () => lite.close(),
  }
}
