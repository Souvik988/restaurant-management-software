import { readdirSync, readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { Db } from './index.js'
import { createDb } from './index.js'

const dir = join(dirname(fileURLToPath(import.meta.url)), 'migrations')

export async function migrate(db: Db) {
  await db.exec('create table if not exists _migrations (name text primary key, applied_at timestamptz not null default now())')
  const done = new Set((await db.query<{ name: string }>('select name from _migrations')).map((r) => r.name))
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.sql')).sort()) {
    if (done.has(f)) continue
    await db.tx(async (q) => {
      // run statements one by one so the same file works on every driver
      for (const stmt of splitSql(readFileSync(join(dir, f), 'utf8'))) await q.query(stmt)
      await q.query('insert into _migrations(name) values ($1)', [f])
    })
    console.log(`migrated ${f}`)
  }
}

export function splitSql(sql: string): string[] {
  return sql.split(/;\s*(?:\n|$)/).map((s) => s.replace(/^\s*--.*$/gm, '').trim()).filter(Boolean)
}

if (process.argv[1] && process.argv[1].endsWith('migrate.ts')) {
  const db = await createDb(); await migrate(db); await db.close()
}
