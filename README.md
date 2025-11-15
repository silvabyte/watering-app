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
- Node-compatible tooling for linting/formatting (installed via `bun install`)
- GitHub CLI (`gh`) authenticated as `silvabyte`

## Getting Started

```bash
bun install
bun run dev
```

The `dev` script runs the TypeScript entry point (`src/index.ts`) with file watching so you get
immediate feedback while tweaking scenarios.

## Tech Stack & Approach

- **ElysiaJS + OpenAPI** – REST services with typed routing, validation, and schema publishing.
- **Treaty clients** – Shared TypeScript clients keep the SPA, simulators, and tests aligned with the
  API contract.
- **WorkOS** – Handles user auth, organization modeling, and tenant-aware session context.
- **Supabase Postgres + Drizzle ORM** – Persistent storage with row-level security and type-safe
  migrations.
- **React + React Router SPA** – Fleet Manager canvas and Unit Manager drawer live in a Bun/Vite
  toolchain with suspense-friendly routing.
- **Tailwind CSS + shadcn/ui** – UI primitives for drawers, forms, and command palettes.
- **React Flow** – Visual canvas for properties, zones, and watering units with drag/drop editing.
- **Bun Tooling** – Scripts for lint/test/build plus Vitest coverage and ESLint/Prettier parity.

## Available Scripts

- `bun run dev` – execute the entry point with hot-reload for iterative modeling
- `bun run build` – bundle the project into `dist/` using Bun's compiler
- `bun run start` – run the compiled output (or the entry file if you are iterating locally)
- `bun run test` / `bun run test:watch` – execute Vitest with Istanbul coverage reports
- `bun run lint` – lint TypeScript sources via ESLint + `@typescript-eslint`
- `bun run format` – format the codebase with Prettier using the shared style guide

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
