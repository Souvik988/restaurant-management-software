/* Client for the Rust engine. If the engine is down or slow the same maths runs in TypeScript,
   so a deploy problem can never stop a restaurant taking orders. */
import { config } from '../config.js'
import { engineer, type EngInput } from './engineering.js'

let healthy = true, lastFail = 0
async function post<T>(path: string, body: unknown, ms = 800): Promise<T | null> {
  if (!config.ENGINE_URL || (!healthy && Date.now() - lastFail < 10_000)) return null
  try {
    const r = await fetch(config.ENGINE_URL + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(ms) })
    if (!r.ok) throw new Error(String(r.status))
    healthy = true; return (await r.json()) as T
  } catch { healthy = false; lastFail = Date.now(); return null }
}

export const engine = {
  menuEngineering: async (items: EngInput[]): Promise<ReturnType<typeof engineer> & { engine: 'rust' | 'ts' }> => {
    const r = await post<ReturnType<typeof engineer>>('/v1/menu-engineering', { items })
    return r ? { ...r, engine: 'rust' } : { ...engineer(items), engine: 'ts' }
  },
  forecast: (history: { dow: number; value: number }[], next_dow: number, horizon = 7) => post<{ points: { dow: number; expected: number; low: number; high: number; confidence: number }[]; weekday_index: number[]; trend_pct_per_week: number }>('/v1/forecast', { history, next_dow, horizon }),
  status: async () => { if (!config.ENGINE_URL) return { engine: 'ts', reason: 'ENGINE_URL not set' }; try { const r = await fetch(config.ENGINE_URL + '/health', { signal: AbortSignal.timeout(800) }); return { engine: r.ok ? 'rust' : 'ts' } } catch { return { engine: 'ts', reason: 'engine unreachable' } } },
}
