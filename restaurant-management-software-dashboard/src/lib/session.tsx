import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { ApiError, api, ping, request, store, type SessionUser } from './api'
import { hydrate } from './live'

export type LiveOutlet = { id: string; name: string; code: string; city?: string; lat?: number | null; lng?: number | null; delivery_radius_km?: number }
type Status = 'checking' | 'login' | 'ready' | 'offline'
type Ctx = {
  status: Status; live: boolean; user: SessionUser | null; outlets: LiveOutlet[]; outletId: string | null; setOutletId: (id: string) => void
  login: (email: string, password: string, org?: string) => Promise<void>; logout: () => void; retry: () => void; useDemo: () => void
}
const C = createContext<Ctx>(null as any)
export const useSession = () => useContext(C)

export function SessionProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>('checking')
  const [user, setUser] = useState<SessionUser | null>(null)
  const [outlets, setOutlets] = useState<LiveOutlet[]>([])
  const [outletId, setOutletIdState] = useState<string | null>(localStorage.getItem('rms.outlet'))
  // No backend configured (static preview deploy): open straight into demo data
  const [demo, setDemo] = useState(!import.meta.env.DEV && !import.meta.env.VITE_API_URL)

  const boot = useCallback(async () => {
    setStatus('checking')
    if (!(await ping())) { setStatus('offline'); return }
    const s = store.get()
    if (!s) { setStatus('login'); return }
    try {
      const me = await api.get<SessionUser>('/api/auth/me'); setUser(me)
      const o = await api.get<{ data: LiveOutlet[] }>('/api/outlets?is_active=true')
      setOutlets(o.data)
      const stored = localStorage.getItem('rms.outlet')
      const pick = o.data.find((x) => x.id === stored)?.id ?? o.data.find((x) => x.code === 'PKS')?.id ?? o.data[0]?.id ?? null
      setOutletIdState(pick)
      if (pick) await hydrate(pick)           // screens open with real data already in place
      setStatus('ready')
    } catch (e) { if (e instanceof ApiError && e.status === 0) setStatus('offline'); else { store.set(null); setStatus('login') } }
  }, [])
  useEffect(() => { boot() }, [boot])
  useEffect(() => { const f = () => { setUser(null); setStatus('login') }; window.addEventListener('rms:logout', f); return () => window.removeEventListener('rms:logout', f) }, [])

  const login = useCallback(async (email: string, password: string, org?: string) => {
    const r = await request('POST', '/api/auth/login', { email, password, ...(org ? { org } : {}) })
    store.set({ access: r.access_token, refresh: r.refresh_token, user: r.user, org: r.org })
    await boot()
  }, [boot])
  const logout = useCallback(() => {
    const s = store.get(); if (s) request('POST', '/api/auth/logout', { refresh_token: s.refresh }).catch(() => {})
    store.set(null); setUser(null); setStatus('login')
  }, [])
  const setOutletId = (id: string) => { localStorage.setItem('rms.outlet', id); setOutletIdState(id); hydrate(id) }

  const value = useMemo<Ctx>(() => ({
    status: demo ? 'ready' : status, live: !demo && status === 'ready', user, outlets, outletId, setOutletId, login, logout, retry: boot, useDemo: () => setDemo(true),
  }), [demo, status, user, outlets, outletId, login, logout, boot])
  return <C.Provider value={value}>{children}</C.Provider>
}
