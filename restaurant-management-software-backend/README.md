# ServeOS Backend

Fastify 5 + TypeScript + Postgres API for the restaurant management dashboard and the customer app.

## Run it (no setup)
```
npm install
npm run seed     # Apna Dhaba demo business, 30 days of history
npm run dev      # http://127.0.0.1:4000
npm test         # 27 tests
```
Dev uses an embedded Postgres (PGlite, stored in `.data/`). Production uses a real Postgres via `DATABASE_URL`.
Demo owner: `owner@apnadhaba.local` (password from `SEED_OWNER_PASSWORD` in `.env`).

## Production
```
docker compose up --build
```
Set `POSTGRES_PASSWORD`, `JWT_SECRET` (32+ random chars), `CORS_ORIGINS`, `OLA_MAPS_API_KEY` in `.env`. Never commit `.env`.

## What is inside
- **Security**: JWT access + rotating refresh tokens, PIN login, roles and permissions (`resource:action`), API keys with scopes, audit log, rate limiting, helmet, CORS.
- **Multi-business**: every row carries `org_id`; one business can never read another's data (tested).
- **Money**: integer paise, server-side pricing, GST, service charge, rounding, coupon caps. Clients cannot set prices.
- **Modules**: auth, catalog (menu, tables, reservations), orders (KOT, pay, split, void), kitchen, customers (wallet, coupons, campaigns), delivery (zones, riders, refunds), inventory (recipes, stock, purchase orders), finance (day close, tax, cashflow), team (attendance, payroll), insights (menu engineering, forecast, Brain advice), platform (themes, API keys, webhooks, audit, live events), maps (Ola proxy), public (customer-app menu and theme).
- **Maps**: the Ola key lives only in `.env`. Browsers call `/api/maps/*`; the server adds the key.
- **Customer-app theme**: Theme Studio publishes to `/api/themes`; the app reads `/api/public/:org/theme`.

Live events: `GET /api/events?access_token=...` (Server-Sent Events).
