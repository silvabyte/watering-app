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

const emptyAuth: AuthBindings = {
  user: null,
  organizationId: null,
  sessionId: null,
  accessToken: null,
  sealedSession: null,
  isAuthenticated: false,
};

export const authPlugin = new Elysia({ name: "auth:workos" }).derive(async ({ request }) => {
  const sessionData =
    readSessionCookie(request.headers.get("cookie")) ??
    readSessionCookie(request.headers.get("Cookie"));

  if (!sessionData) {
    return { auth: emptyAuth };
  }

  try {
    const cookieSession = workos.userManagement.loadSealedSession({
      sessionData,
      cookiePassword: env.WORKOS_COOKIE_PASSWORD,
    });

    const result = await cookieSession.authenticate();
    if (!result.authenticated) {
      return { auth: emptyAuth };
    }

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
  } catch {
    return { auth: emptyAuth };
  }
});

declare module "elysia" {
  interface Context {
    auth: AuthBindings;
  }
}
