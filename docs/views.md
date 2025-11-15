# Watering App Views

This guide expands on the UI workflows referenced in the [README](../README.md),
[docs/goals.md](./goals.md), and [docs/architecture.md](./architecture.md). It focuses on how people
interact with the Fleet Manager canvas and the Unit Manager drawer while switching between personal
and commercial tenants.

## Fleet Manager View

- **Canvas Layout** – Built with React Flow and styled via Tailwind + shadcn. Each property renders as
  a swimlane with zone groupings; watering units appear as draggable nodes showing status badges
  (Idle, Watering, Alerted).
- **Interactions** – Drag/drop units between zones, multi-select via marquee, and trigger contextual
  actions (bulk start/stop, assign cadence templates). Selecting a node syncs details to the Unit
  Manager drawer.
- **Data Flow** – Canvas state hydrates from Treaty-typed REST calls (`GET /tenants/:id/canvas`) and
  submits changes via `PATCH /tenants/:id/zones`. Optimistic updates keep the UI snappy while
  Drizzle-backed webhooks reconcile authoritative state.
- **Tenant Context Switching** – WorkOS session metadata informs the currently active organization.
  The view surfaces a context switcher that re-fetches Treaty clients scoped to the selected tenant,
  ensuring Supabase row-level security gates every query as outlined in [docs/architecture.md](./architecture.md).

## Unit Manager View

- **Drawer Behavior** – Slides in from the right whenever a canvas node is selected. Presents telemetry
  snapshots (last 10 readings), hydration history charts, and actionable controls (start/stop watering,
  adjust cadence, update timezone overrides).
- **Telemetry Sources** – Data arrives from Treaty-client subscriptions to `/units/:id/telemetry` and
  summarized Drizzle queries (recent alerts, maintenance logs). Offline detection thresholds described
  in [docs/goals.md](./goals.md#3-hardware-integration-expectations) bubble up as warnings.
- **Manual Overrides** – Drawer actions call `/units/:id/commands` with WorkOS-authenticated JWTs. The
  UI displays Treaty-provided type hints so command payloads stay aligned with backend expectations.
- **Context Awareness** – Switching tenants resets drawer state, clears cached Treaty clients, and
  rehydrates from tenant-scoped endpoints to avoid leaking data across WorkOS organizations.

## UX Considerations

- Maintain parity between keyboard/mouse workflows (arrow-key navigation, enter to open drawer) to
  support fleet operators using large displays.
- Provide inline links from each view back to [docs/goals.md](./goals.md) so stakeholders understand
  why features exist, and to [docs/architecture.md](./architecture.md) for details on telemetry, RLS,
  and command APIs.
- Mirror terminology across all docs: “Fleet Manager canvas,” “Unit Manager drawer,” “watering units,”
  and “zones” should match what contributors read in the [README](../README.md).
