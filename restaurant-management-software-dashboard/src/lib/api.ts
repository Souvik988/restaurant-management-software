/* Thin client for the backend API: auth header, silent token refresh, friendly errors, polling hook. */
import { useCallback, useEffect, useRef, useState } from 'react'

export const API_URL: string = (import.meta.env.VITE_API_URL as string | undefined) ?? (import.meta.env.DEV ? 'http://127.0.0.1:4000' : '')
const KEY = 'rms.auth.v1'

export type SessionUser = { id: string; name: string; email: string; role: string; outlet_ids: string[]; org_id: string }
type Stored = { access: string; refresh: string; user: SessionUser; org?: { id: string; slug: string; name?: string } }

export const store = {
  get(): Stored | null { try { return JSON.parse(localStorage.getItem(KEY) ?? 'null') } catch { return null } },
  set(s: Stored | null) { s ? localStorage.setItem(KEY, JSON.stringify(s)) : localStorage.removeItem(KEY) },
}

export class ApiError extends Error {
  constructor(public status: number, message: string, public code?: string, public details?: { path: string; message: string }[]) { super(message) }
}

let refreshing: Promise<boolean> | null = null
async function refresh(): Promise<boolean> {
  const s = store.get(); if (!s) return false
  refreshing ??= (async () => {
    try {
      const r = await fetch(`${API_URL}/api/auth/refresh`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ refresh_token: s.refresh }) })
      if (!r.ok) return false
      const j = await r.json(); store.set({ ...s, access: j.access_token, refresh: j.refresh_token, user: j.user }); return true
    } catch { return false } finally { setTimeout(() => (refreshing = null), 0) }
  })()
  return refreshing
}

export async function request<T = any>(method: string, path: string, body?: unknown, retry = true): Promise<T> {
  const s = store.get()
  let res: Response
  try {
    res = await fetch(`${API_URL}${path}`, { method, headers: { ...(body !== undefined ? { 'content-type': 'application/json' } : {}), ...(s ? { authorization: `Bearer ${s.access}` } : {}) }, body: body !== undefined ? JSON.stringify(body) : undefined })
  } catch { throw new ApiError(0, 'Cannot reach the server. Check your connection.', 'network') }
  if (res.status === 401 && retry && s && (await refresh())) return request<T>(method, path, body, false)
  if (res.status === 401 && s) { store.set(null); window.dispatchEvent(new Event('rms:logout')) }
  if (res.status === 204) return undefined as T
  const json = await res.json().catch(() => null)
  if (!res.ok) throw new ApiError(res.status, json?.details?.[0] ? `${json.details[0].path ? json.details[0].path + ': ' : ''}${json.details[0].message}` : json?.message ?? 'Something went wrong', json?.error, json?.details)
  return json as T
}
export const api = {
  get: <T = any>(p: string) => request<T>('GET', p),
  post: <T = any>(p: string, b?: unknown) => request<T>('POST', p, b ?? {}),
  patch: <T = any>(p: string, b: unknown) => request<T>('PATCH', p, b),
  put: <T = any>(p: string, b: unknown) => request<T>('PUT', p, b),
  del: <T = any>(p: string) => request<T>('DELETE', p),
}

export async function ping(): Promise<boolean> {
  try { const r = await fetch(`${API_URL}/health`, { signal: AbortSignal.timeout(2500) }); return r.ok && (await r.json())?.ok === true } catch { return false }
}

/** GET with loading / error state and optional polling. Pass null to skip. */
export function useApi<T = any>(path: string | null, opts: { poll?: number } = {}) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<ApiError | null>(null)
  const [loading, setLoading] = useState(!!path)
  const alive = useRef(true)
  const load = useCallback(async (quiet = false) => {
    if (!path) return
    if (!quiet) setLoading(true)
    try { const d = await api.get<T>(path); if (alive.current) { setData(d); setError(null) } } catch (e) { if (alive.current) setError(e as ApiError) } finally { if (alive.current) setLoading(false) }
  }, [path])
  useEffect(() => { alive.current = true; setData(null); load(); const t = opts.poll ? setInterval(() => load(true), opts.poll) : undefined; return () => { alive.current = false; if (t) clearInterval(t) } }, [load, opts.poll])
  return { data, error, loading, reload: () => load(true) }
}

/** Live server events. Asks for a short-lived stream ticket, connects, and reconnects with a fresh ticket if the link drops. */
export function subscribe(onEvent: (type: string, data: any) => void, outletId?: string): () => void {
  let es: EventSource | null = null, stopped = false, retry: ReturnType<typeof setTimeout> | undefined
  const connect = async () => {
    if (stopped) return
    try {
      const { ticket } = await request<{ ticket: string }>('POST', '/api/events/ticket', {})
      if (stopped) return
      es = new EventSource(`${API_URL}/api/events?ticket=${encodeURIComponent(ticket)}${outletId ? `&outlet_id=${outletId}` : ''}`)
      es.onmessage = (e) => { try { const m = JSON.parse(e.data); onEvent(m.type, m.data) } catch { /* ignore */ } }
      es.onerror = () => { es?.close(); es = null; if (!stopped) retry = setTimeout(connect, 2000) }
    } catch { if (!stopped) retry = setTimeout(connect, 4000) }
  }
  connect()
  return () => { stopped = true; es?.close(); if (retry) clearTimeout(retry) }
}

export const paiseToRupees = (p: number) => Math.round(p) / 100
