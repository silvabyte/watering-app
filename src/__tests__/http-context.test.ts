import type { User } from "@workos-inc/node";
import { describe, expect, it, vi, beforeEach } from "vitest";

import { requireAuthContext, requireTenantContext } from "../http/context";
import { authenticateRequest, type AuthBindings } from "../http/auth/request";
import type { Database } from "../db/client";
import type { Tenant } from "../db/schema";
import { ensureTenantForOrg } from "../http/tenant-scope";

vi.mock("../http/auth/request", () => ({
  authenticateRequest: vi.fn(),
}));

vi.mock("../http/tenant-scope", () => ({
  ensureTenantForOrg: vi.fn(),
}));

const mockedAuthenticate = authenticateRequest as unknown as ReturnType<typeof vi.fn>;
const mockedEnsureTenant = ensureTenantForOrg as unknown as ReturnType<typeof vi.fn>;

const baseUser = {
  id: "user_123",
  email: "grower@example.com",
  firstName: "Grower",
  lastName: "One",
} as User;

const demoAuth: AuthBindings = {
  user: baseUser,
  organizationId: "org_123",
  sessionId: "session_123",
  accessToken: "token",
  sealedSession: "sealed",
  isAuthenticated: true,
};

const demoTenant: Tenant = {
  id: "tenant_123",
  workosOrgId: "org_123",
  name: "Demo Tenant",
  slug: "demo-tenant",
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe("requireAuthContext", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("returns an error payload when the user is missing", async () => {
    mockedAuthenticate.mockResolvedValueOnce({ ...demoAuth, user: null, organizationId: null });
    const set = { status: 200 };
    const result = await requireAuthContext({ request: new Request("http://localhost"), set });

    expect(result).toEqual({ error: "Not authenticated" });
    expect(set.status).toBe(401);
  });

  it("returns the auth bindings when the user and organization are present", async () => {
    mockedAuthenticate.mockResolvedValueOnce(demoAuth);
    const set = { status: 200 };

    const result = await requireAuthContext({ request: new Request("http://localhost"), set });

    expect(result).toEqual({ auth: demoAuth });
    expect(set.status).toBe(200);
  });
});

describe("requireTenantContext", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mockedAuthenticate.mockResolvedValue(demoAuth);
  });

  const db = { placeholder: true } as unknown as Database;

  it("returns tenant context when the tenant can be resolved", async () => {
    mockedEnsureTenant.mockResolvedValueOnce(demoTenant);

    const set = { status: 200 };
    const result = await requireTenantContext({
      request: new Request("http://localhost"),
      set,
      db,
    });

    expect(result).toEqual({ auth: demoAuth, tenant: demoTenant });
    expect(set.status).toBe(200);
  });

  it("returns a 404 when no tenant can be resolved", async () => {
    mockedEnsureTenant.mockResolvedValueOnce(null);

    const set = { status: 200 };
    const result = await requireTenantContext({
      request: new Request("http://localhost"),
      set,
      db,
    });

    expect(result).toEqual({ error: "Tenant not found" });
    expect(set.status).toBe(404);
  });
});
