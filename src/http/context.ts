import type { User } from "@workos-inc/node";

import type { Database } from "../db/client";
import type { Tenant } from "../db/schema";
import { authenticateRequest, type AuthBindings } from "./auth/request";
import { ensureTenantForOrg } from "./tenant-scope";

interface MutableStatus {
  status?: number | string;
}

interface RequestContextArgs {
  request: Request;
  set: MutableStatus;
}

interface TenantContextArgs extends RequestContextArgs {
  db: Database;
}

interface ErrorPayload {
  error: string;
}

interface AuthSuccess {
  auth: AuthBindings & { user: User; organizationId: string };
}

interface TenantSuccess {
  auth: AuthSuccess["auth"];
  tenant: Tenant;
}

type AuthResult = AuthSuccess | ErrorPayload;
type TenantResult = TenantSuccess | ErrorPayload;

export async function requireAuthContext(args: RequestContextArgs): Promise<AuthResult> {
  const { request, set } = args;
  const auth = await authenticateRequest(request);

  if (!auth.user || !auth.organizationId) {
    set.status = 401;
    return { error: "Not authenticated" };
  }

  const enrichedAuth: AuthSuccess["auth"] = {
    ...auth,
    user: auth.user,
    organizationId: auth.organizationId,
  };

  return { auth: enrichedAuth };
}

export async function requireTenantContext(args: TenantContextArgs): Promise<TenantResult> {
  const authResult = await requireAuthContext(args);
  if ("error" in authResult) {
    return authResult;
  }

  const { auth } = authResult;
  const tenant = await ensureTenantForOrg({
    db: args.db,
    organizationId: auth.organizationId,
    personalUser: auth.user,
  });

  if (!tenant) {
    args.set.status = 404;
    return { error: "Tenant not found" };
  }

  return { auth, tenant };
}
