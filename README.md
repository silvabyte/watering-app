# Watering App

A multi-tenant watering operations platform that pairs the original deterministic scheduling engine
with a WorkOS-authenticated SPA, Supabase/Drizzle persistence, and hardware-friendly REST APIs. This
repo now tracks the full stack: ElysiaJS services with Treaty/OpenAPI contracts, a React Flow-powered
Fleet Manager canvas, and Unit Manager drawers for telemetry + overrides. Start with this README for
tooling expectations, then dive into [docs/goals.md](./docs/goals.md) for vision and
[docs/architecture.md](./docs/architecture.md) for implementation details. UI workflows live in
[docs/views.md](./docs/views.md).

## Prerequisites

- Bun `>= 1.3.1`
- Supabase CLI `>= 1.200.0` (install via `brew install supabase/tap/supabase` or `npm i -g supabase`)
- WorkOS account with AuthKit enabled (grab the API Key, Client ID, webhook secret, configure the hosted login + logout redirects, and set `FLEET_APP_BASE_URL` to your frontend origin)
- Node-compatible tooling for linting/formatting (installed via `bun install`)
- GitHub CLI (`gh`) authenticated as `silvabyte`

## Getting Started

1. Copy the environment template so Supabase, Drizzle, and the Bun servers share the same
   connection string (the template now includes WorkOS AuthKit, `FLEET_APP_BASE_URL`, and
   `VITE_API_BASE_URL` entries—`VITE_API_BASE_URL` should point to your Bun API origin, e.g.
   `http://localhost:4000` during development):

   ```bash
   cp .env.example .env
   ```

2. Install dependencies and run the default dev watcher:

   ```bash
    bun install
    bun run dev
   ```

   The `dev` script runs the TypeScript entry point (`src/index.ts`) with file watching so you get
   immediate feedback while tweaking scenarios. Use `bun run start:api` to boot the Elysia server
   that powers Fleet Manager flows once the database is ready.

### Supabase local workflow

This repo ships a Supabase CLI stack for Postgres/RLS parity. You must keep the local stack running
before running Drizzle migrations (`bun run db:migrate`) or invoking API endpoints.

```bash
supabase start        # boots Postgres + Studio using DATABASE_URL from .env
supabase status       # confirm every service is healthy before running Bun scripts
supabase db reset     # reapply drizzle-generated SQL plus seed data (see supabase/seed.sql)
```

`supabase db reset` will load migrations from `supabase/migrations` and automatically seed fixtures
from [`supabase/seed.sql`](./supabase/seed.sql) so the Fleet Manager canvas has test
tenants/properties the moment you `bun run start:api`. Adjust that seed file whenever you need a new
demo narrative. See
[`docs/architecture.md`](./docs/architecture.md) for the Drizzle ⇄ Supabase loop and
[`docs/local-dev.md`](./docs/local-dev.md) for the day-to-day checklist.

### Hosted AuthKit workflow

WorkOS serves the hosted login UI—your Bun server only needs to proxy users to the correct URL and
store the sealed session cookie it returns.

- Configure the WorkOS Dashboard to use `http://localhost:4000/auth/workos/login` as the login
  endpoint and `http://localhost:4000/auth/workos/callback` as the redirect URI.
- Kick off auth by navigating to `/auth/workos/login?returnTo=/fleet`. The optional `returnTo`
  parameter must stay on the same origin.
- Fetch `/api/session` from the SPA to hydrate user + organization data once the cookie is set.
- Sign out via `/auth/workos/logout`—this clears the cookie locally and redirects through WorkOS to
  the logout redirect configured in `.env`.

### Fleet Manager canvas (React Flow)

- Ensure Supabase is running (`bun run supabase:start`), apply migrations/seed, and boot the Bun API
  via `bun run start:api`.
- Start the React Flow-powered Fleet Manager UI with `bun run dev:fleet`, then open
  `http://localhost:5173`.
- After signing in via the WorkOS flow, the frontend calls `/api/session` and `/api/fleet` via
  Treaty. `VITE_API_BASE_URL` ensures those requests hit the Bun host that issued the session cookie
  (defaults to `http://localhost:4000`). When deploying the SPA under a different domain, set that
  variable to your HTTPS API origin so cookies remain valid. Use the refresh button in the UI to pull
  the latest Drizzle state.

## Tech Stack & Approach

- **ElysiaJS + OpenAPI** – REST services with typed routing, validation, and schema publishing.
- **Treaty clients** – Shared TypeScript clients keep the SPA, simulators, and tests aligned with the
  API contract.
- **WorkOS** – Handles user auth, organization modeling, and tenant-aware session context.
- **Supabase Postgres + Drizzle ORM** – Supabase CLI runs the local Postgres instance while Drizzle
  owns the canonical schema + SQL artifacts (`bun run db:generate`, `bun run db:migrate`).
- **React + React Router SPA** – Fleet Manager canvas and Unit Manager drawer live in a Bun/Vite
  toolchain with suspense-friendly routing.
- **Tailwind CSS + shadcn/ui** – UI primitives for drawers, forms, and command palettes.
- **React Flow** – Visual canvas for properties, zones, and watering units with drag/drop editing.
- **Bun Tooling** – Scripts for lint/test/build plus Vitest coverage and ESLint/Prettier parity.

## Available Scripts

- `bun run dev` – execute the entry point with hot-reload for iterative modeling
- `bun run build` – bundle the project into `dist/` using Bun's compiler
- `bun run start` – run the compiled output (or the entry file if you are iterating locally)
- `bun run start:api` – boot the Elysia API after `supabase start` to exercise Fleet Manager flows
- `bun run test` / `bun run test:watch` – execute Vitest with Istanbul coverage reports
- `bun run lint` – lint TypeScript sources via ESLint + `@typescript-eslint`
- `bun run format` – format the codebase with Prettier using the shared style guide
- `bun run db:generate` / `bun run db:migrate` – generate and apply Drizzle migrations against Supabase
- `bun run db:sync [full|generate|migrate]` – run the Drizzle → Supabase loop with `.env` preloaded
- `bun run db:push` – regenerate SQL and push the schema through the Supabase CLI using `DATABASE_URL`
- `bun run supabase:start|stop|status` – manage the local Supabase stack without retyping CLI commands
- `bun run dev:fleet` / `bun run build:fleet` – run or build the Vite-powered Fleet Manager canvas UI

## Testing Strategy

Vitest runs in the Bun runtime with the Node test environment. Coverage is collected through
`@vitest/coverage-istanbul` to maintain parity with future CI expectations. Tests live next to
source (`src/__tests__`) so they evolve with the code they describe. When making changes, add or
update Vitest specs to validate the assumptions behind your watering logic.

## Architecture & Reasoning

- **Multi-tenant stack** – WorkOS orgs map to Supabase tenants. Drizzle migrations and middleware
  propagate `tenant_id` scopes automatically (see [docs/architecture.md](./docs/architecture.md)).
- **Configuration-first engine** – `src/config.ts` still seeds timezone overrides and cadence defaults,
  letting the legacy scheduler (`createWateringPlan`) prove out rules before wiring real data.
- **Typed contracts** – Treaty-generated clients sit alongside shared interfaces in `src/types.ts`,
  while strict TypeScript settings (see `tsconfig.json`) keep both server and SPA honest.
- **Tooling parity** – ESLint, Prettier, Vitest, and Bun scripts mirror other Silvabyte repos, easing
  CI onboarding and shared workflows.

## Roadmap

- **Fleet Manager canvas** – React Flow experience with drag/drop zones, WorkOS tenant context
  switching, and Treaty-backed state (see [docs/views.md](./docs/views.md) and [docs/goals.md](./docs/goals.md)).
- **Unit Manager drawer** – Telemetry snapshots, manual overrides, and command history synced with
  Supabase via Treaty (`/units/:id/telemetry`, `/units/:id/commands`).
- **Multi-tenancy rollout** – WorkOS-driven tenant switching, Supabase row-level security policies,
  and Drizzle migrations for commercial pilots.
- **Hardware integration** – REST polling/telemetry endpoints, offline detection, and hardware
  simulators, described in [docs/architecture.md](./docs/architecture.md#hardware-integration) and
  [docs/goals.md](./docs/goals.md#3-hardware-integration-expectations).
