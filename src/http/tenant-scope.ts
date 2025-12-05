import type { User } from "@workos-inc/node";

import type { Database } from "../db/client";
import { tenants, type Tenant } from "../db/schema";

export const PERSONAL_ORG_PREFIX = "personal:";
const PERSONAL_TENANT_SUFFIX = "Garden";

export interface PersonalTenantMetadata {
  organizationId: string;
  name: string;
  slug: string;
}

export function derivePersonalOrgId(userId: string): string {
  const trimmedId = userId.trim();
  return `${PERSONAL_ORG_PREFIX}${trimmedId}`;
}

export function isPersonalOrgId(
  organizationId: string | null | undefined,
): organizationId is string {
  return typeof organizationId === "string" && organizationId.startsWith(PERSONAL_ORG_PREFIX);
}

export function derivePersonalTenantMetadata(user: User): PersonalTenantMetadata {
  const handle = resolvePersonalHandle(user);
  const organizationId = derivePersonalOrgId(user.id);
  const name = buildPersonalTenantName(handle);
  const slugSeed = `${PERSONAL_ORG_PREFIX}${handle}-${user.id}`;

  return {
    organizationId,
    name,
    slug: slugify(slugSeed),
  };
}

export async function ensureTenantForOrg(params: {
  db: Database;
  organizationId: string;
  personalUser?: User | null;
}): Promise<Tenant | null> {
  const { db, organizationId, personalUser } = params;

  if (!organizationId) {
    return null;
  }

  const existing = await findTenant(db, organizationId);
  if (existing) {
    return existing;
  }

  if (!isPersonalOrgId(organizationId)) {
    return null;
  }

  if (!personalUser) {
    throw new Error("Unable to derive personal tenant without an authenticated user.");
  }

  const { name, slug } = derivePersonalTenantMetadata(personalUser);
  const inserted = await db
    .insert(tenants)
    .values({
      workosOrgId: organizationId,
      name,
      slug,
    })
    .onConflictDoNothing({
      target: tenants.workosOrgId,
    })
    .returning();

  const createdTenant = inserted.at(0);
  if (createdTenant) {
    return createdTenant;
  }

  return findTenant(db, organizationId);
}

export function slugify(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");
}

async function findTenant(db: Database, organizationId: string) {
  const tenant = await db.query.tenants.findFirst({
    where: (tenantTable, { eq }) => eq(tenantTable.workosOrgId, organizationId),
  });
  return tenant ?? null;
}

function resolvePersonalHandle(user: User): string {
  if (user.firstName && user.lastName) {
    return `${user.firstName} ${user.lastName}`.trim();
  }

  if (user.firstName) {
    return user.firstName.trim();
  }

  if (user.email) {
    const [localPart] = user.email.split("@");
    if (localPart) {
      return localPart;
    }
  }

  return "Personal";
}

function buildPersonalTenantName(handle: string): string {
  const normalized = handle.trim();
  if (!normalized) {
    return `Personal ${PERSONAL_TENANT_SUFFIX}`;
  }

  const possessive = normalized.endsWith("s") ? `${normalized}'` : `${normalized}'s`;
  return `${possessive} ${PERSONAL_TENANT_SUFFIX}`;
}
