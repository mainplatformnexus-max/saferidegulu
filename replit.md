# Save Ride Gulu Admin Management

Admin dashboard for the Save Ride Gulu boda-boda (motorcycle taxi) ride-hailing platform in Gulu, Uganda. Dispatchers and operations managers use this to monitor live rides, manage riders and customers, track money, and handle problems.

This is a **fully serverless, static frontend** — no backend server, no Postgres, no Drizzle. All data comes directly from Firebase Realtime Database calls made from the browser. It is meant to be deployed as a static site (e.g. on Vercel).

## Run & Operate

- `pnpm --filter @workspace/save-ride-gulu run dev` — run the admin frontend locally (served at `/`)
- `pnpm --filter @workspace/save-ride-gulu run build` — production static build, output to `artifacts/save-ride-gulu/dist/public`
- `pnpm run typecheck` — typecheck across all packages
- No `DATABASE_URL`, no API server, no backend routes — the previous Postgres/Express backend (artifacts/api-server, lib/db, lib/api-spec, lib/api-zod, lib/api-client-react) was removed since the app never used it; Firebase Realtime Database was always the real data source (see `src/lib/firebase-hooks.ts`)

## Deploying to Vercel

- `artifacts/save-ride-gulu/vercel.json` configures the build (`pnpm install` + `pnpm --filter @workspace/save-ride-gulu run build`), output directory (`dist/public`), and SPA rewrites for client-side routing.
- Set Vercel's project root to `artifacts/save-ride-gulu` (or adjust the build command paths if deploying from the repo root).
- No environment variables are required at deploy time — the Firebase config and admin credentials are in the client bundle (see Architecture decisions).

## Stack

- pnpm workspace (single frontend package), Node.js 24, TypeScript 5.9
- Frontend: React 18 + Vite + Tailwind CSS + shadcn/ui + Recharts + wouter
- Data: Firebase Realtime Database (client SDK, no server) — see `src/lib/firebase-hooks.ts`
- Auth: hardcoded local admin login (no Firebase Auth, no backend session)

## Where things live

- `artifacts/save-ride-gulu/src/lib/firebase.ts` — Firebase app/Realtime Database initialization
- `artifacts/save-ride-gulu/src/lib/firebase-hooks.ts` — all data fetching/mutations (users, bodas, requests, transactions, dashboard aggregates)
- `artifacts/save-ride-gulu/src/contexts/auth-context.tsx` — hardcoded admin login/session (localStorage-backed)
- `artifacts/save-ride-gulu/src/pages/` — React pages (Dashboard, Users, UserDetail, Bodas, BodaDetail, Requests, RequestDetail, Login)
- `artifacts/save-ride-gulu/src/components/` — Shared layout (AppLayout, Sidebar)

## Architecture decisions

- **No backend**: the site is 100% client-side static files, deployable anywhere (Vercel, Netlify, static hosting). All data reads/writes go straight to Firebase Realtime Database from the browser.
- **Admin login is hardcoded**, not Firebase Auth: email `admin@saveride.com`, password `admin@123`, checked client-side in `auth-context.tsx` and persisted to `localStorage`. This is a demo-grade login, not secure authentication — anyone who reads the bundled JS can see the credentials and the Firebase Realtime Database rules are the only real access control.
- All monetary values in UGX (Ugandan Shillings)

## Product

- **Dashboard**: KPI cards, 30-day revenue bar chart, request status donut, recent activity feed
- **Users**: searchable customer list → detail with rides, wallet, transactions, activities; suspend/activate controls
- **Bodas**: searchable driver fleet → detail with moto info, ride history, rating, last-known location
- **Requests**: tabbed dispatch board (All/Active/Accepted/Done/Cancelled) → detail with full customer + boda info

## User preferences

- Name displayed prominently: "SAVE RIDE GULU" in large bold text at the top of the sidebar
- Admin login: `admin@saveride.com` / `admin@123` (hardcoded, not Firebase Auth)
- Currency: UGX (Ugandan Shillings)
- Serverless only — no backend server; deploy target is Vercel

## Gotchas

- Google Fonts `@import url(...)` must be the VERY FIRST line of index.css — before `@import 'tailwindcss'`
- The Firebase Realtime Database has no server-side validation — any write-side bug in `firebase-hooks.ts` mutations goes straight to production data
- `vite.config.ts` falls back to `PORT=5173`/`BASE_PATH=/` when unset so the same config works both in Replit's managed dev workflow and in a plain Vercel build

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
