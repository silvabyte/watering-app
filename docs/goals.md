# Watering App Goals

This document supplements the high-level overview in the [README](../README.md) and the technical
decisions captured in [docs/architecture.md](./architecture.md). Use it to align on why we are
expanding beyond the original sandbox and what success looks like for both product and engineering
teams.

## 1. Product Vision

- Deliver a full-stack watering operations platform that spans scheduling logic, authenticated user
  experiences, and hardware coordination.
- Standardize on WorkOS-managed authentication and organization modeling so personal hobbyists and
  commercial fleets can share the same surface with tenant-aware isolation.
- Persist data in Supabase Postgres, with Drizzle ORM powering schema evolution, migrations, and
  type-safe data access. All backend services run on ElysiaJS with OpenAPI + Treaty typed contracts,
  exposing REST endpoints consumed by the React SPA.

## 2. Target Personas

- **Personal Hobbyist** – signs in via WorkOS personal tenant, manages a handful of watering units,
  and relies on defaults documented in the [README](../README.md). Needs approachable telemetry and
  quick manual overrides from the Unit Manager drawer without multi-property complexity.
- **Commercial Property / Fleet Manager** – operates across multiple properties with dozens of
  watering units per site. Requires a Fleet Manager canvas powered by React Flow to visualize zones,
  bulk trigger schedules, and audit telemetry. Multi-tenancy (per WorkOS organization → Supabase
  tenant) keeps contracts, assets, and audit logs isolated while allowing admins to switch contexts.

## 3. Hardware Integration Expectations

- ElysiaJS services expose REST endpoints for watering units to poll commands (`/units/{id}/command`)
  and push telemetry (`/units/{id}/telemetry`). Treaty-generated types back these contracts so both
  firmware simulators and the SPA share schemas.
- Latency expectations: sub-2s end-to-end for command dispatch confirmation, <10s for routine
  telemetry ingestion. Hardware must buffer at least 50 events locally to survive intermittent
  connectivity and replay them with idempotent IDs.
- Offline detection relies on missed heartbeat thresholds stored per tenant; see
  [docs/architecture.md](./architecture.md) for deeper transport reasoning.

## 4. Functional Goals

- **Fleet Manager Canvas** – React Flow canvas that visualizes properties, zones, and per-unit
  status badges. Supports drag/drop grouping, contextual menus, and WorkOS tenant switching hooks.
- **Per-Unit Manager Drawer** – slide-over detail view showing live telemetry snapshots, history
  charts, and manual override actions (start/stop watering, update cadence).
- **Treaty-Typed API Surface** – every view (canvas, drawer, onboarding wizard) consumes Treaty
  clients generated from the OpenAPI spec so UI state aligns with server contracts.

## 5. Non-Functional Goals

- **Multi-Tenancy Isolation** – WorkOS organizations map to Supabase schemas / row-level policies.
  Every query must include tenant scopes enforced by Drizzle helpers and middleware described in
  [docs/architecture.md](./architecture.md).
- **Typed API Guarantees** – OpenAPI definitions kept in sync with Treaty clients; CI blocks merges
  when drift occurs. Shared TypeScript types live alongside Drizzle models for end-to-end safety.
- **Security & Reliability** – WorkOS handles SSO/OAuth flows, device-based MFA, and admin controls.
  Supabase manages HA Postgres, while Drizzle migrations run via Bun scripts with automated rollbacks
  on failure.

## 6. Success Metrics & Milestones

- **MVP** – Single personal tenant managed via WorkOS sandbox, Supabase schema deployed with Drizzle,
  Fleet Manager canvas renders demo data, and hardware simulator passes REST contract tests.
- **Commercial Pilot** – Multi-property tenants with RLS enforced, WorkOS org switching in the SPA,
  and Fleet Manager canvas editing real data while Unit Manager drawer supports overrides.
- **Hardware-in-the-Loop** – Physical or simulated units execute watering plans end-to-end with
  telemetry replay, latency targets met, and offline detection alerted in the UI.
- **Documentation Completeness** – README, [docs/architecture.md](./architecture.md), and
  `docs/views.md` cross-reference these goals so new contributors can ramp within one sprint.
