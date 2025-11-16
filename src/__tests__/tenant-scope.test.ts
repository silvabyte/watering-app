import type { User } from "@workos-inc/node";
import { describe, expect, it, vi } from "vitest";

import type { Database } from "../db/client";
import type { Tenant } from "../db/schema";
import {
  derivePersonalOrgId,
  derivePersonalTenantMetadata,
  ensureTenantForOrg,
  isPersonalOrgId,
} from "../http/tenant-scope";

const baseUser = {
  id: "user_123",
  email: "solo@example.com",
  firstName: "Solo",
  lastName: "Grower",
} as User;

describe("tenant-scope helpers", () => {
  it("derives a stable personal organization id", () => {
    const orgId = derivePersonalOrgId(baseUser.id);
    expect(orgId).toBe("personal:user_123");
  });

  it("detects personal organization ids", () => {
    const personalOrgId = derivePersonalOrgId(baseUser.id);
    expect(isPersonalOrgId(personalOrgId)).toBe(true);
    expect(isPersonalOrgId("org_abc")).toBe(false);
  });

  it("builds personal tenant metadata from the user profile", () => {
    const metadata = derivePersonalTenantMetadata(baseUser);
    expect(metadata.name).toContain("Solo");
    expect(metadata.slug).toContain("user-123");
  });
});

describe("ensureTenantForOrg", () => {
  it("returns an existing tenant without inserting", async () => {
    const existingTenant = makeTenant({
      workosOrgId: "org_existing",
      name: "Existing Tenant",
    });

    const findFirst = vi.fn().mockResolvedValue(existingTenant);
    const insert = vi.fn();

    const db = makeDb(findFirst, insert);

    const tenant = await ensureTenantForOrg({
      db,
      organizationId: existingTenant.workosOrgId,
    });

    expect(tenant).toEqual(existingTenant);
    expect(insert).not.toHaveBeenCalled();
  });

  it("creates a tenant for a personal organization id", async () => {
    const personalOrgId = derivePersonalOrgId(baseUser.id);
    const findFirst = vi.fn().mockResolvedValue(null);
    const insertedTenant = makeTenant({
      workosOrgId: personalOrgId,
      name: "Solo's Garden",
      slug: "solo-garden",
    });

    const { db, returning } = makeDbWithInsert(findFirst, insertedTenant);

    const tenant = await ensureTenantForOrg({
      db,
      organizationId: personalOrgId,
      personalUser: baseUser,
    });

    expect(returning).toHaveBeenCalled();
    expect(tenant).toEqual(insertedTenant);
  });

  it("returns null for unknown non-personal organization ids", async () => {
    const findFirst = vi.fn().mockResolvedValue(null);
    const insert = vi.fn();
    const db = makeDb(findFirst, insert);

    const tenant = await ensureTenantForOrg({
      db,
      organizationId: "org_missing",
    });

    expect(tenant).toBeNull();
  });

  it("throws when creating a personal tenant without user context", async () => {
    const personalOrgId = derivePersonalOrgId(baseUser.id);
    const findFirst = vi.fn().mockResolvedValue(null);
    const insert = vi.fn();
    const db = makeDb(findFirst, insert);

    await expect(
      ensureTenantForOrg({
        db,
        organizationId: personalOrgId,
      }),
    ).rejects.toThrow(/personal tenant/i);
  });
});

function makeTenant(overrides: Partial<Tenant>): Tenant {
  return {
    id: overrides.id ?? "tenant_123",
    workosOrgId: overrides.workosOrgId ?? "org_test",
    slug: overrides.slug ?? "test-tenant",
    name: overrides.name ?? "Test Tenant",
    createdAt: overrides.createdAt ?? new Date(),
    updatedAt: overrides.updatedAt ?? new Date(),
  };
}

function makeDb(findFirst: ReturnType<typeof vi.fn>, insert: ReturnType<typeof vi.fn>): Database {
  return {
    query: {
      tenants: {
        findFirst,
      },
    },
    insert,
  } as unknown as Database;
}

function makeDbWithInsert(
  findFirst: ReturnType<typeof vi.fn>,
  insertedTenant: Tenant,
): { db: Database; returning: ReturnType<typeof vi.fn> } {
  const returning = vi.fn().mockResolvedValue([insertedTenant]);
  const onConflictDoNothing = vi.fn().mockReturnValue({ returning });
  const values = vi.fn().mockReturnValue({
    onConflictDoNothing,
    returning,
  });
  const insert = vi.fn().mockReturnValue({
    values,
  });

  return {
    db: makeDb(findFirst, insert as unknown as ReturnType<typeof vi.fn>),
    returning,
  };
}
