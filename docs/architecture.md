# Watering App Architecture Notes

These notes expand on the platform goals outlined in [docs/goals.md](./goals.md) and the contributor
orientation described in the [README](../README.md). They are the source of truth for how the
multi-tenant watering platform is composed across backend, frontend, and hardware integrations.

## Stack Overview

- **Runtime & Tooling** – Bun remains the scripting and testing runtime, giving us fast TypeScript
  execution and parity with Vitest, ESLint, and Drizzle CLI workflows.
- **API Layer** – ElysiaJS services expose REST endpoints documented via OpenAPI. Treaty generates
  fully typed clients for both the React SPA and firmware simulators, ensuring contract integrity.
- **Authentication & Org Modeling** – WorkOS manages user identity, organization membership, and
  session context. When a user signs in without a WorkOS organization, the backend deterministically
  derives a `personal:`-prefixed organization id from their WorkOS user id so the APIs and SPA can
  operate in solo mode. Backend middleware exchanges WorkOS tokens (or the derived personal scope) for
  tenant-scoped JWTs used against Supabase.
- **Persistence** – Supabase Postgres stores tenants, properties, watering units, zones, telemetry,
  and command logs. Drizzle ORM defines schemas, migrations, and query helpers that automatically
  inject tenant predicates (RLS).
- **Front-End Surface** – React + React Router SPA styled with Tailwind CSS and shadcn/ui components.
  React Flow powers the Fleet Manager canvas, while drawers and command panels reuse shadcn patterns.
- **Observability** – Structured logging (pino) and metrics (OpenTelemetry exporters) capture state
  transitions, especially during hardware polling and multi-tenant access checks.

## Supabase + Drizzle workflow

The schema of record lives in `src/db/schema.ts` (Drizzle) and the SQL artifacts checked into
`drizzle/` + `supabase/migrations/`. Every contributor should follow the same apply loop:

1. Copy `.env.example` to `.env` so `DATABASE_URL` points at the Supabase CLI database.
2. Start the Supabase stack (`bun run supabase:start`) and confirm `bun run supabase:status` is green.
3. Run `bun run db:sync full` (wrapper around `scripts/drizzle-sync.ts`) to generate SQL and apply it to
   the running database with `.env` preloaded.
4. Copy or rename the newest `drizzle/*.sql` file into `supabase/migrations` (e.g.,
   `cp drizzle/0000_eager_titania.sql supabase/migrations/0002_new_change.sql`) so `supabase db reset`
   stays deterministic.
5. Execute `supabase db reset` to reapply migrations and load [`supabase/seed.sql`](../supabase/seed.sql)
   fixtures for the Fleet Manager canvas.
6. Boot the API (`bun run start:api`) or SPA flows once the database + seed data are in place.

This flow keeps Supabase Studio, Drizzle migrations, and Bun servers aligned while preserving the seed
storyline shared across demos.

## Hosted AuthKit integration

- WorkOS hosts the auth UI; our Bun server just redirects users to the correct AuthKit URL via
  `/auth/workos/login` and stores the sealed session returned to `/auth/workos/callback`.
- Sessions are sealed with a shared `WORKOS_COOKIE_PASSWORD` and written to an HTTP-only cookie
  (`sb.workos.session`). The `authPlugin` in `src/http/auth/plugin.ts` deserializes the cookie on every
  request and exposes the WorkOS user/org on `ctx.auth`.
- `/api/session` returns the authenticated WorkOS profile + organization so the Fleet Manager SPA can
  hydrate nav state without exposing tokens to the browser.
- `/auth/workos/logout` clears the cookie locally and hits the WorkOS logout endpoint, after which
  users are redirected to the `WORKOS_LOGOUT_REDIRECT` URL configured in `.env`.

## Fleet Manager canvas runtime

- The React Flow canvas lives inside `src/fleet` and is served via Vite for local development
  (`bun run dev:fleet`). Static builds land in `dist-fleet/` for future hosting behind Bun/Elysia.
- `/api/fleet` aggregates tenant → property → watering unit → zone data using Drizzle relations so the
  frontend receives a single snapshot to draw the canvas.
- `/api/session` + `/api/fleet` requests are issued via Treaty with `credentials: "include"`. During
  development the client targets `http://localhost:4000`, matching the host that set the WorkOS session
  cookie.
- `FLEET_APP_BASE_URL` controls where the Bun auth flow redirects after a successful login; set it to
  your Vite origin in development and to the deployed SPA URL in production.
- `VITE_API_BASE_URL` tells the Treaty client which origin to call; point it at the Bun API host
  (default `http://localhost:4000`). When deploying the SPA separately, set this variable to your HTTPS
  API origin and configure cookies for `SameSite=None`.

## Domain & Multi-Tenancy

- **Entity Hierarchy** – Users (WorkOS identities) belong to organizations/tenants. Each tenant owns
  one or more properties; properties contain watering units, and units expose multiple zones/nozzles
  with independent cadences.
- **Tenant Isolation** – WorkOS organization ID becomes the tenant key stored on every Supabase table.
  Row-level security policies ensure each query includes `tenant_id = current_setting('app.tenant')`.
  Drizzle helpers set the session value before executing statements to prevent accidental leaks.
- **Personal Tenants** – Solo operators who do not belong to a WorkOS organization are assigned a
  synthetic `personal:{workos_user_id}` scope. The API lazily provisions a tenant row the first time
  this scope is encountered, ensuring `/api/session` and `/api/fleet` work identically for both
  commercial and personal users without special-case UI logic.
- **Role Mapping** – WorkOS directory roles (Owner, Manager, Operator) map to Supabase roles that gate
  canvas editing, manual overrides, and telemetry exports. Frontend state machines consume role
  claims to conditionally render controls.

## Planned → Live Lifecycle

- **Storage** – `watering_units` now includes a `unit_lifecycle` enum column (`planned`, `live`). Every
  new unit defaults to `planned` so hobbyists can model their properties before hardware is provisioned.
- **Activation Flow** – Planned nodes surface a floating detail panel with guidance plus an action to
  open the discovery modal. `GET /api/hardware/discover` currently returns stubbed serial numbers, and
  `POST /api/units/:id/activate` binds the selected serial while flipping the lifecycle to `live`.
- **UI Treatment** – Planned units render with dashed borders, muted heartbeat copy, and contextual
  badges in both the canvas and property summaries. Live units regain telemetry and show their serial
  numbers in the unit detail panel.
- **Seed Data** – `supabase/seed.sql` inserts at least one planned unit alongside live units so new
  contributors can demo the workflow immediately after `supabase db reset`.

## Hardware Integration

- **Command Polling** – Units poll `GET /units/{unitId}/command` on a 5s cadence. Responses include
  Treaty-modeled payloads with sequence numbers, expiry timestamps, and signed WorkOS tenant claims.
- **Telemetry Push** – Units POST to `/units/{unitId}/telemetry` with batches up to 50 samples.
  Schemas capture moisture %, flow rate, voltage, and alert codes. Idempotency keys prevent duplicate
  writes if connectivity flaps.
- **Offline Detection** – Missed heartbeats trigger the backend to mark units as `Unreachable` and
  notify the Fleet Manager canvas. Buffering rules mirror the thresholds documented in
  [docs/goals.md](./goals.md#3-hardware-integration-expectations).
- **Firmware Simulation** – Local simulators use the same Treaty clients as the SPA, making it easy to
  run hardware-in-the-loop tests before deploying field firmware.

## Front-End Responsibilities

- **Fleet Manager Canvas** – React Flow renders properties as swimlanes and zones as drop targets.
  Canvas data hydrates from `GET /tenants/:tenantId/canvas` and submits edits through patch endpoints
  that mutate Drizzle models. Canvas interactions and multi-tenant context switching are detailed in
  [docs/views.md](./views.md).
- **Floating Action Surface** – The canvas now owns the full viewport. A floating action bar summons
  overlay panels for properties, planned-unit details, and hardware discovery so future controls can
  be added without reflowing the canvas or swapping routes.
- **Unit Manager Drawer** – When a node is selected, the SPA opens a drawer with Treaty-backed queries
  for telemetry snapshots, maintenance history, and manual override commands. Optimistic updates are
  reconciled against server-side events streamed over SSE/WebSocket bridges.
- **Routing & Session State** – React Router gates protected routes by checking WorkOS session data.
  Tenant switchers invalidate cached Treaty clients to avoid leaking data across organizations.

## Legacy Engine Appendix

- **Configuration Boundary** – `src/config.ts` still provides sensible defaults for cadence modeling,
  timezone overrides, and buffer windows, making it easy to bootstrap tenant seeds or offline sims.
- **Deterministic Scheduling** – `createWateringPlan` advances fixed frequency increments until a
  future recommendation is produced, ensuring recoverability even after missing logs.
- **Type Contracts** – Shared interfaces live in `src/types.ts`. They now complement Treaty-generated
  contracts by anchoring domain types (e.g., `PlantSchedule`, `WateringPlan`) used in offline testing.
- **Testing Strategy** – Vitest (running via Bun) relies on fake timers so deterministic expectations
  survive across timezones. Coverage remains mandatory for scheduling utilities before they are wired
  into the multi-tenant stack.

## Future Enhancements

- Expand Drizzle schema modules to include audit tables for WorkOS-driven admin actions.
- Introduce background jobs (e.g., Bun workers or Supabase functions) that reconcile telemetry gaps
  and notify tenants.
- Generate SDKs (TypeScript + Rust) from the OpenAPI specification so hardware vendors can integrate
  without touching the core repo.
