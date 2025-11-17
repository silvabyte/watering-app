# Planning Notes (2025-11-16)

1. **Fix Bun entry points & scripts**
   - Point `package.json` `module`/`main`/scripts at the actual watering entry (`src/watering/index.ts`) or add a new root shim so `bun run dev|build|start` work again.
2. **Sanitize WorkOS auth logging**
   - Remove raw cookie/session logs from `src/http/auth/request.ts`, keeping only non-sensitive metadata.
3. **Secure hardware routes**
   - Require authenticated device credentials for `/api/units/:id/command` and `/api/units/:id/telemetry`, deriving tenant scope server-side.
4. **SameSite cookie configuration**
   - Allow `SameSite=None; Secure` when the SPA lives on a different origin so WorkOS sessions survive cross-origin deployments.
5. **RLS/docs alignment**
   - Either implement the promised tenant session / RLS setup or update docs to describe the current trust boundary.
6. **Automated test coverage**
   - Add Vitest suites for the new API endpoints, Treaty client, and Fleet UI flows beyond the legacy watering plan tests.
7. **In-app planning workflow**
   - a. Backend planning APIs: add authenticated endpoints to create properties and planned watering units so first-time users can stage layouts without seeding.
   - b. Fleet UI planning tools: expose “Add property” / “Add planned unit” actions in the floating UI, wired to the new APIs with optimistic updates.
   - c. Activation polish: surface newly created units immediately in the canvas and keep the discovery flow available for linking hardware later.

