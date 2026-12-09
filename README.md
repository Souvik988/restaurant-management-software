# ServeOS: restaurant management system

- `restaurant-management-software-dashboard/`: the staff dashboard (React, Vite, Tailwind). Deploys to Vercel.
- `restaurant-management-software-backend/`: the shared API (Fastify, TypeScript, Postgres) plus `engine/`, the Rust service for menu intelligence and forecasting. One backend serves the dashboard, the customer app and the website. See its `API.md`.
- `design/`: design boards.

## Run locally
```
cd restaurant-management-software-backend
npm install && npm run seed && npm run dev          # API on :4000
cargo build --release --manifest-path engine/Cargo.toml   # optional Rust engine on :4100
cd ../restaurant-management-software-dashboard
npm install && npm run dev                            # dashboard on :5180
```
Demo sign-in after seeding: `owner@apnadhaba.local` with the `SEED_OWNER_PASSWORD` you set in the backend `.env`.

## Deploy
- Dashboard: Vercel, root directory `restaurant-management-software-dashboard`, env `VITE_API_URL` = your API URL.
- Backend: any host that runs a long-lived container (Fly.io, Railway, Render, a VPS). It needs persistent connections for real time, so it cannot run on Vercel functions. `docker compose up --build` in the backend folder runs API + Postgres.
