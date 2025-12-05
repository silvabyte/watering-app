import type { User } from "@workos-inc/node";

import { env } from "../../env";
import { workos } from "../../workos";
import { derivePersonalOrgId } from "../tenant-scope";
import { readSessionCookie } from "./session-cookie";

export interface AuthBindings {
  user: User | null;
  organizationId: string | null;
  sessionId: string | null;
  accessToken: string | null;
  sealedSession: string | null;
  isAuthenticated: boolean;
}

export const emptyAuth: AuthBindings = {
  user: null,
  organizationId: null,
  sessionId: null,
  accessToken: null,
  sealedSession: null,
  isAuthenticated: false,
};

/**
 * Standalone WorkOS auth checker.
 * Extracts + validates a session from raw Cookie headers.
 */
export async function authenticateRequest(request: Request): Promise<AuthBindings> {
  const rawCookieHeader =
    request.headers.get("cookie") ?? request.headers.get("Cookie") ?? "<missing>";

  const sessionData = readSessionCookie(rawCookieHeader);

  if (!sessionData) {
    console.warn("[auth] No WorkOS session cookie found on request");
    return emptyAuth;
  }

  try {
    const cookieSession = workos.userManagement.loadSealedSession({
      sessionData,
      cookiePassword: env.WORKOS_COOKIE_PASSWORD,
    });

    const result = await cookieSession.authenticate();

    if (!result.authenticated) {
      console.warn("[auth] Cookie authentication failed", result);
      return emptyAuth;
    }

    const user: User | null = (result as { user?: User | null }).user ?? null;
    if (!user) {
      console.error("[auth] Authenticated WorkOS session did not return a user");
      return emptyAuth;
    }

    console.info("[auth] Cookie authentication succeeded", {
      userId: user.id,
      organizationId: result.organizationId,
      sessionId: result.sessionId,
    });

    const derivedOrganizationId = result.organizationId ?? derivePersonalOrgId(user.id);

    return {
      user,
      organizationId: derivedOrganizationId,
      sessionId: result.sessionId,
      accessToken: result.accessToken,
      sealedSession: sessionData,
      isAuthenticated: true,
    };
  } catch (err) {
    console.error("[auth] Failed to read WorkOS session", err);
    return emptyAuth;
  }
}
