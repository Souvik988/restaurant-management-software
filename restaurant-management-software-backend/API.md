# ServeOS API: one backend for the dashboard, the customer app and the website

Base URL: your server (`http://127.0.0.1:4000` in development). JSON in, JSON out. Money is always integer **paise** (₹349 = `34900`).
Errors: `{ "error": "code", "message": "Human readable", "details": [...] }`.

## Who calls what
| Client | Auth | Use |
|---|---|---|
| Customer app / website, browsing | none | `/api/public/:org/*` |
| Customer app, ordering | API key (`x-api-key`) with `orders:write` scope | `POST /api/orders`, `GET /api/orders/:id` |
| Dashboard / staff | `Authorization: Bearer <access token>` | everything |
| Integrations | API key (scopes) | create in Settings, or `POST /api/api-keys` |

## Sign in (staff)
- `POST /api/auth/login` `{ email, password }` or `POST /api/auth/pin` `{ pin, outlet_id }` returns `access_token`, `refresh_token`.
- `POST /api/auth/refresh` `{ refresh_token }` (tokens rotate; reuse is rejected). `POST /api/auth/logout`.

## Public (no login, cached, rate limited)
- `GET /api/public/:org/menu?outlet_id=` categories + dishes with live price and availability
- `GET /api/public/:org/outlets`, `GET /api/public/:org/nearest?lat=&lng=` nearest outlet that delivers there
- `GET /api/public/:org/theme` the live app theme (colours, sections, banners, festival schedule)

## Ordering
- `POST /api/delivery/quote` `{ outlet_id, pincode }` is the address deliverable, with fee and ETA
- `POST /api/coupons/validate` `{ code, subtotal_paise }`
- `POST /api/orders` `{ outlet_id, type, channel, customer, delivery_address, coupon_code, items:[{item_id, qty}] }` returns the order with server-calculated totals. Prices are never taken from the client.
- `POST /api/orders/:id/pay`, `POST /api/orders/:id/status`, `POST /api/orders/:id/refunds`

## Real time
1. `POST /api/events/ticket` (authenticated) returns a 60-second stream ticket
2. `GET /api/events?ticket=...&outlet_id=` is a Server-Sent Events stream of `{ type, outlet, at, data }`
   Types: `order.created order.updated order.paid kot.created kot.updated stock.low menu.availability delivery.assigned delivery.updated refund.requested po.received`.
   Reconnect with a fresh ticket if the stream drops. Works across any number of server instances (Postgres NOTIFY).
- Webhooks: `POST /api/webhooks` for HMAC-SHA256 signed (`x-signature: sha256=...`) delivery of the same events.

## Maps (Ola Maps, key stays on the server)
`GET /api/maps/autocomplete|geocode|reverse`, `POST /api/maps/directions`, `GET /api/maps/style` for MapLibre.

## Intelligence (rule based, explainable, no AI model)
`GET /api/insights/menu-engineering` · `/forecast` · `/advice` · `/series` · `/dashboard` · `/basket` · `/cohorts` · `/anomalies`.
Heavy maths runs in the Rust engine (`engine/`), with an identical TypeScript fallback.

The full list of routes: start the server and see `src/modules/*.ts` (each file is one area: catalog, orders, kitchen, customers, delivery, inventory, finance, team, insights, platform, maps, public).
