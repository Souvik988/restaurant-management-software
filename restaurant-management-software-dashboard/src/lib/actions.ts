/* Write actions. In live mode they call the API (server is the source of truth, then real-time refreshes the screens).
   In demo mode (no server) they do nothing, and the screens keep their local behaviour. */
import { api, ApiError } from './api'
import { isLive, liveReload } from './live'
import { toast } from '@/components/ui'

export const live = isLive
const fail = (e: unknown) => { toast(e instanceof ApiError ? e.message : 'That did not save. Try again.', 'hot') }

/** Run an API call; on failure show why and refresh from the server so the screen never lies. */
export async function act<T>(fn: () => Promise<T>, resync?: () => Promise<unknown>): Promise<T | undefined> {
  try { return await fn() } catch (e) { fail(e); resync?.().catch(() => {}); return undefined }
}

export const kotStatus = (id: string, status: 'cooking' | 'ready' | 'served' | 'cancelled') => api.post(`/api/kots/${id}/status`, { status })
export const orderStatus = (id: string, status: string, extra: Record<string, unknown> = {}) => api.post(`/api/orders/${id}/status`, { status, ...extra })
export const soldOut = (itemId: string, out: boolean, outletId?: string) => api.post('/api/kitchen/86', { item_id: itemId, sold_out: out, outlet_id: outletId })

export type CartLine = { itemId: string; qty: number; note?: string }
export const createOrder = (o: { outletId: string; mode: 'Dine-in' | 'Takeaway' | 'Delivery'; tableId?: string; customerId?: string; guests?: number; lines: CartLine[] }) =>
  api.post('/api/orders', { outlet_id: o.outletId, type: o.mode === 'Dine-in' ? 'dine_in' : o.mode === 'Takeaway' ? 'takeaway' : 'delivery', channel: 'pos', table_id: o.tableId, customer_id: o.customerId, guests: o.guests,
    items: o.lines.map((l) => ({ item_id: l.itemId, qty: l.qty, note: l.note })) })
export const addToOrder = (orderId: string, lines: CartLine[]) => api.post(`/api/orders/${orderId}/items`, { items: lines.map((l) => ({ item_id: l.itemId, qty: l.qty, note: l.note })) })
export const fireKot = (orderId: string) => api.post(`/api/orders/${orderId}/kot`, {})
export const payOrder = (orderId: string, method: string, amountPaise: number) => api.post(`/api/orders/${orderId}/pay`, { payments: [{ method, amount_paise: amountPaise }] })
export const reload = liveReload
