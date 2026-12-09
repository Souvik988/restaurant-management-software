/* Ola Maps, proxied. The API key stays on the server; browsers only ever see /api/maps/*. */
import type { FastifyInstance, FastifyRequest } from 'fastify'
import { z } from 'zod'
import { config } from '../config.js'
import { HttpError } from '../lib/errors.js'

const OLA = 'https://api.olamaps.io'
const origin = (req: FastifyRequest) => `${req.protocol}://${req.headers.host}`

async function ola(path: string, params: Record<string, string> = {}, init: RequestInit = {}) {
  if (!config.OLA_MAPS_API_KEY) throw new HttpError(503, 'Maps are not configured. Add OLA_MAPS_API_KEY on the server.', 'maps_not_configured')
  const url = new URL(path.startsWith('http') ? path : OLA + path)
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v)
  url.searchParams.set('api_key', config.OLA_MAPS_API_KEY)
  const res = await fetch(url, { ...init, signal: AbortSignal.timeout(12_000) })
  return res
}
async function json(res: Response): Promise<any> {
  const body: any = await res.json().catch(() => null)
  if (!res.ok) throw new HttpError(res.status === 429 ? 429 : 502, body?.error_message || 'The maps service could not answer. Try again.', 'maps_error')
  return body
}

export default async function (app: FastifyInstance) {
  const guard = app.guard('outlets:read')

  app.get('/api/maps/status', { preHandler: guard }, async () => ({ configured: !!config.OLA_MAPS_API_KEY, provider: 'Ola Maps' }))

  app.get('/api/maps/autocomplete', { preHandler: guard }, async (req) => {
    const q = z.object({ q: z.string().min(2).max(120), lat: z.string().optional(), lng: z.string().optional() }).parse(req.query)
    const body = await json(await ola('/places/v1/autocomplete', { input: q.q, ...(q.lat && q.lng ? { location: `${q.lat},${q.lng}` } : {}) }))
    return { data: (body.predictions ?? []).map((p: any) => ({ id: p.place_id ?? p.reference, description: p.description, main: p.structured_formatting?.main_text, secondary: p.structured_formatting?.secondary_text })) }
  })

  app.get('/api/maps/geocode', { preHandler: guard }, async (req) => {
    const q = z.object({ address: z.string().min(3).max(200) }).parse(req.query)
    const body = await json(await ola('/places/v1/geocode', { address: q.address }))
    return { data: (body.geocodingResults ?? []).map((r: any) => ({ address: r.formatted_address, lat: r.geometry?.location?.lat, lng: r.geometry?.location?.lng })) }
  })

  app.get('/api/maps/reverse', { preHandler: guard }, async (req) => {
    const q = z.object({ lat: z.coerce.number().min(-90).max(90), lng: z.coerce.number().min(-180).max(180) }).parse(req.query)
    const body = await json(await ola('/places/v1/reverse-geocode', { latlng: `${q.lat},${q.lng}` }))
    const r = body.results?.[0]
    return { address: r?.formatted_address ?? null, components: r?.address_components ?? [] }
  })

  app.post('/api/maps/directions', { preHandler: guard }, async (req) => {
    const b = z.object({ origin: z.object({ lat: z.number(), lng: z.number() }), destination: z.object({ lat: z.number(), lng: z.number() }) }).parse(req.body)
    const body = await json(await ola('/routing/v1/directions', { origin: `${b.origin.lat},${b.origin.lng}`, destination: `${b.destination.lat},${b.destination.lng}` }, { method: 'POST' }))
    const route = body.routes?.[0]; const leg = route?.legs?.[0]
    return { distance_m: leg?.distance ?? null, duration_s: leg?.duration ?? null, polyline: route?.overview_polyline ?? null }
  })

  /* Map style + tiles for MapLibre in the dashboard. Public by necessity (the map library cannot send headers),
     so it is allow-listed to tile paths and rate limited. */
  app.get('/api/maps/style', { config: { rateLimit: { max: 60, timeWindow: '1 minute' } } }, async (req, reply) => {
    const name = z.object({ name: z.enum(['default-light-standard', 'default-dark-standard', 'default-basic']).default('default-light-standard') }).parse(req.query).name
    const res = await ola(`/tiles/vector/v1/styles/${name}/style.json`)
    const text = (await res.text()).replaceAll(OLA, `${origin(req)}/api/maps/proxy`).replace(/[?&]api_key=[^"]+/g, '')
    if (!res.ok) throw new HttpError(502, 'Could not load the map style', 'maps_error')
    reply.header('cache-control', 'public, max-age=3600').type('application/json').send(text)
  })

  app.get('/api/maps/proxy/*', { config: { rateLimit: { max: 3000, timeWindow: '1 minute' } } }, async (req, reply) => {
    const path = '/' + (req.params as any)['*']
    if (!/^\/(tiles|fonts)\//.test(path) || path.includes('..')) throw new HttpError(403, 'Not allowed', 'forbidden')
    const search = Object.fromEntries(new URL(req.url, 'http://x').searchParams); delete search.api_key
    const res = await ola(path, search)
    const type = res.headers.get('content-type') ?? 'application/octet-stream'
    reply.code(res.status).header('cache-control', 'public, max-age=86400').type(type)
    if (type.includes('json')) return reply.send((await res.text()).replaceAll(OLA, `${origin(req)}/api/maps/proxy`).replace(/[?&]api_key=[^"]+/g, ''))
    return reply.send(Buffer.from(await res.arrayBuffer()))
  })
}
