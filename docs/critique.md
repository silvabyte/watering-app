# Watering App Critique

## 1. Broken Bun Entry Points

`package.json` still points to the deleted `src/index.ts`, so `bun run dev|build|start` fail before the API or CLI can boot.

```12:18:package.json
"module": "./src/index.ts",
"main": "./src/index.ts",
"scripts": {
  "dev": "bun run --watch ./src/index.ts",
  // ... existing code ...
}
```

**Fix:** repoint `module`, `main`, and the scripts at `src/watering/index.ts` (or re-export from a new `src/index.ts`) so the documented commands work again.

## 2. Sensitive Session Logging

The WorkOS auth plugin logs the raw `cookie` header and session metadata for every request, exposing sealed session cookies and user/org IDs in stdout.

```26:48:src/http/auth/plugin.ts
const rawCookie = request.headers.get("cookie") ?? request.headers.get("Cookie") ?? "<missing>";
console.info("[authPlugin] Incoming cookie header", rawCookie);
```

**Fix:** stop logging cookies entirely and restrict authentication logs to non-sensitive IDs or hashed markers.

## 3. Hardware Routes Lack Authentication & Tenant Guardrails

`GET /api/units/:unitId/command` and `POST /api/units/:unitId/telemetry` trust the caller-provided `unitId` (and even `tenantId` in the body) with no authentication. Anyone who learns a UUID can read pending commands or spoof telemetry across tenants.

```235:305:src/http/app.ts
unit
  .get("/command", async ({ params }) => {
    const command = await db.query.unitCommands.findFirst({
      where: (fields, { and, eq, inArray }) =>
        and(eq(fields.unitId, params.unitId), inArray(fields.status, ["pending", "sent"])),
    });
```

**Fix:** adopt WorkOS AuthKit API keys for devices, derive unit + tenant from the authenticated key, and enforce tenant filters before querying or mutating state.

## 4. SameSite Cookie Blocks Cross-Origin SPA

`serializeSessionCookie` hardcodes `SameSite=Lax`, so the SPA cannot live on a different origin even though the README instructs operators to deploy it separately.

```1:22:src/http/auth/session-cookie.ts
const BASE_COOKIE_FLAGS = [
  "Path=/",
  "HttpOnly",
  "SameSite=Lax",
  Bun.env.NODE_ENV === "production" ? "Secure" : null,
];
```

**Fix:** make SameSite configurable and emit `SameSite=None; Secure` when the SPA origin differs from the API origin (production should require HTTPS).

## 5. Docs Promise RLS Enforcement That Doesn’t Exist

The architecture doc claims Drizzle helpers set `tenant_id = current_setting('app.tenant')`, yet the project uses a plain Postgres-js connection with no session guardrails or Supabase RLS policies.

```1:13:src/db/client.ts
const connection = postgres(env.DATABASE_URL, {
  prepare: false,
  max: 10,
});
export const db = drizzle(connection, { schema });
```

**Fix:** either implement the documented per-request tenant session (plus matching RLS policies) or update the docs to describe the actual trust model.

## 6. New Surfaces Lack Automated Tests

Vitest still covers only the legacy `createWateringPlan`, leaving the Elysia API, WorkOS auth flow, and Fleet SPA untested despite the new critical surface area.

```16:64:src/__tests__/watering.test.ts
describe("createWateringPlan", () => {
  it("calculates the next watering date in the future", () => {
    // ...
  });
```

**Fix:** add Vitest suites for the API routes (session, fleet, hardware), auth plugin, and Treaty client behaviors, plus component tests or integration tests for the Fleet UI.
