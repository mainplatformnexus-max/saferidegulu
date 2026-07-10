# Save Ride Gulu Admin Management

Admin dashboard for the Save Ride Gulu boda-boda (motorcycle taxi) ride-hailing platform in Gulu, Uganda. Dispatchers and operations managers use this to monitor live rides, manage riders and customers, track money, and handle problems.

## Run & Operate

- `pnpm --filter @workspace/save-ride-gulu run dev` — run the admin frontend (served at `/`)
- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080, served at `/api`)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string (pre-configured)

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React 18 + Vite + Tailwind CSS + shadcn/ui + Recharts + wouter
- API: Express 5 (artifacts/api-server)
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (zod/v4), drizzle-zod
- API codegen: Orval (from OpenAPI spec in lib/api-spec/openapi.yaml)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — single source of truth for all API contracts
- `lib/db/src/schema/` — Drizzle schema (users, bodas, motos, rides, requests, wallets, transactions, activities)
- `artifacts/api-server/src/routes/` — Express route handlers (dashboard, users, bodas, requests)
- `artifacts/save-ride-gulu/src/pages/` — React pages (Dashboard, Users, UserDetail, Bodas, BodaDetail, Requests, RequestDetail)
- `artifacts/save-ride-gulu/src/components/` — Shared layout (AppLayout, Sidebar)

## Architecture decisions

- Firebase integration is planned but not yet wired — the app uses Postgres/Drizzle for now; all schema and seed data is realistic Gulu-area data
- Bodas route: `/bodas/locations` is declared before `/bodas/:bodaId` to prevent route shadowing
- Sub-resource endpoints (getUserRides, getBodaRides, etc.) take only the path param — no pagination — to avoid Orval TS2308 collision between Zod schemas and TypeScript types
- All monetary values in UGX (Ugandan Shillings); all amounts stored as numeric in DB

## Product

- **Dashboard**: KPI cards, 30-day revenue bar chart, request status donut, recent activity feed
- **Users**: searchable customer list → detail with rides, wallet, transactions, activities; suspend/activate controls
- **Bodas**: searchable driver fleet → detail with moto info, ride history, rating, last-known location
- **Requests**: tabbed dispatch board (All/Active/Accepted/Done/Cancelled) → detail with full customer + boda info

## User preferences

- Name displayed prominently: "SAVE RIDE GULU" in large bold text at the top of the sidebar
- Firebase integration to be added later — user will paste Firebase credentials when ready
- Currency: UGX (Ugandan Shillings)

## Gotchas

- After every OpenAPI spec change, run `pnpm --filter @workspace/api-spec run codegen` before touching any frontend files
- Never add query params to sub-resource endpoints that already have path params (e.g. /users/:id/rides) — Orval generates duplicate type names causing TS2308
- `sql.raw()` for array IN clauses is an injection risk — always use drizzle `inArray()` instead
- Google Fonts `@import url(...)` must be the VERY FIRST line of index.css — before `@import 'tailwindcss'`

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
