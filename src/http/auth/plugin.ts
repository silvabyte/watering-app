import type { User } from "@workos-inc/node";
import { Elysia } from "elysia";

import { env } from "../../env";
import { workos } from "../../workos";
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

export const authPlugin = new Elysia({ name: "auth:workos" }).derive(async ({ request }) => {
  const rawCookie = request.headers.get("cookie") ?? request.headers.get("Cookie") ?? "<missing>";
  console.info("[authPlugin] Incoming cookie header", rawCookie);
  const sessionData = readSessionCookie(rawCookie);

  if (!sessionData) {
    console.warn("[authPlugin] No WorkOS session cookie found on request");
    return { auth: emptyAuth };
  }

  try {
    const cookieSession = workos.userManagement.loadSealedSession({
      sessionData,
      cookiePassword: env.WORKOS_COOKIE_PASSWORD,
    });

    const result = await cookieSession.authenticate();
    if (!result.authenticated) {
      console.warn("[authPlugin] Cookie authentication failed", result);
      return { auth: emptyAuth };
    }
    console.info("[authPlugin] Cookie authentication succeeded", {
      userId: result.user.id,
      organizationId: result.organizationId,
      sessionId: result.sessionId,
    });
    return {
      auth: {
        user: result.user,
        organizationId: result.organizationId ?? null,
        sessionId: result.sessionId,
        accessToken: result.accessToken,
        sealedSession: sessionData,
        isAuthenticated: true,
      },
    };
  } catch (error) {
    console.error("[authPlugin] Failed to read WorkOS session", error);
    return { auth: emptyAuth };
  }
});
