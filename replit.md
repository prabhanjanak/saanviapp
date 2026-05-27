# Saanvi Resorts Management System

A full-stack internal resort management tool for Saanvi Resorts (Thuppur, Shivamogga). Staff tool with 3 roles (admin, management, employee), green+white premium theme, web dashboard + mobile app.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5 (port 8080, artifact path `/api`)
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)
- Web: React + Vite + Tailwind CSS + shadcn/ui + wouter + Recharts
- Mobile: Expo + Expo Router + React Query

## Where things live

- `lib/db/src/schema/` — all DB schema files (users, rooms, guests, bookings, menu, orders, activities, bills)
- `lib/api-spec/openapi.yaml` — OpenAPI spec (source of truth for API contracts)
- `lib/api-client-react/src/generated/` — generated hooks + Zod schemas
- `artifacts/api-server/src/routes/` — all route handlers
- `artifacts/saanvi-web/src/pages/` — all web pages
- `artifacts/saanvi-web/src/components/Layout.tsx` — sidebar layout
- `artifacts/saanvi-mobile/app/` — Expo screens
- `artifacts/saanvi-mobile/contexts/AuthContext.tsx` — auth state

## Architecture decisions

- Contract-first: OpenAPI spec → codegen → shared hooks in `@workspace/api-client-react`
- Auth: SHA256 password hashing with salt "saanvi_salt"; token is base64("userId:email:role")
- Token stored in localStorage (web) and AsyncStorage (mobile); set via `setAuthTokenGetter` for Expo
- Drizzle numeric fields come back as strings — route handlers call `parseFloat()` before returning
- Activities split into two routers: `activitiesRouter` (/activities) and `activityBookingsRouter` (/activity-bookings)

## Product

- **Web Dashboard** (at `/`): Login + 9 pages: Dashboard, Rooms, Bookings, Guests, Menu, Orders, Activities, Bills, Users
- **Mobile App** (at `/mobile/`): Login + 5 tabs: Dashboard, Rooms, Bookings, Food Orders, Profile
- **API Server** (at `/api`): Full REST API for all resort operations

## Demo Credentials

- admin@saanviresorts.com / admin123 (full access)
- manager@saanviresorts.com / admin123 (no user management)
- employee@saanviresorts.com / admin123 (limited access)

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- Always run `pnpm --filter @workspace/api-spec run codegen` after changing `openapi.yaml`
- Don't run `pnpm dev` at workspace root — use `restart_workflow` tool
- Drizzle numeric fields return as strings; always parseFloat before sending to client
- Expo app needs `setBaseUrl(https://${EXPO_PUBLIC_DOMAIN})` called before API requests

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
