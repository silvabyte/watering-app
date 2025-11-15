import type { Event, Organization } from "@workos-inc/node";
import { swagger } from "@elysiajs/swagger";
import { Elysia, t } from "elysia";
import { and, eq } from "drizzle-orm";

import { db } from "../db/client";
import { tenants, telemetryEvents, wateringUnits } from "../db/schema";
import { env } from "../env";
import { workos } from "../workos";
import { authPlugin } from "./auth/plugin";
import type { AuthBindings } from "./auth/plugin";
import {
  readSessionCookie,
  serializeEmptySessionCookie,
  serializeSessionCookie,
} from "./auth/session-cookie";

const DEFAULT_RETURN_PATH = "/";
const LOGIN_ERROR_PATH = "/login?reason=auth_failed";

const app = new Elysia()
  .use(
    swagger({
      documentation: {
        info: {
          title: "Watering App API",
          version: "0.1.0",
          description: "ElysiaJS + Treaty surface for fleet + hardware coordination.",
        },
      },
      path: "/api/docs",
      autoDarkMode: true,
    }),
  )
  .use(authPlugin)
  .get(
    "/auth/workos/login",
    ({ query }) => {
      const returnTo = sanitizeReturnTo(query.returnTo);
      const authorizationUrl = workos.userManagement.getAuthorizationUrl({
        clientId: env.WORKOS_CLIENT_ID,
        redirectUri: env.WORKOS_REDIRECT_URI,
        state: encodeState({ returnTo }),
      });

      return redirectResponse(authorizationUrl);
    },
    {
      query: t.Object({
        returnTo: t.Optional(t.String()),
      }),
    },
  )
  .get(
    "/auth/workos/callback",
    async ({ query, request }) => {
      const redirectPath = sanitizeReturnTo(decodeState(query.state)?.returnTo);

      try {
        const authResponse = await workos.userManagement.authenticateWithCode({
          code: query.code,
          clientId: env.WORKOS_CLIENT_ID,
          ipAddress: request.headers.get("x-forwarded-for") ?? undefined,
          userAgent: request.headers.get("user-agent") ?? undefined,
          session: {
            sealSession: true,
            cookiePassword: env.WORKOS_COOKIE_PASSWORD,
          },
        });

        if (!authResponse.sealedSession) {
          throw new Error("WorkOS did not return a sealed session");
        }

        return redirectResponse(redirectPath, serializeSessionCookie(authResponse.sealedSession));
      } catch {
        return redirectResponse(LOGIN_ERROR_PATH, serializeEmptySessionCookie());
      }
    },
    {
      query: t.Object({
        code: t.String(),
        state: t.Optional(t.String()),
      }),
    },
  )
  .get("/auth/workos/logout", async (ctx) => {
    const auth = ctx.auth as AuthBindings;
    const { request } = ctx;
    const sessionData =
      auth.sealedSession ??
      readSessionCookie(request.headers.get("cookie")) ??
      readSessionCookie(request.headers.get("Cookie"));

    const clearedCookie = serializeEmptySessionCookie();

    if (!sessionData) {
      return redirectResponse(env.WORKOS_LOGOUT_REDIRECT, clearedCookie);
    }

    try {
      const cookieSession = workos.userManagement.loadSealedSession({
        sessionData,
        cookiePassword: env.WORKOS_COOKIE_PASSWORD,
      });

      const logoutUrl = await cookieSession.getLogoutUrl({ returnTo: env.WORKOS_LOGOUT_REDIRECT });
      return redirectResponse(logoutUrl, clearedCookie);
    } catch {
      return redirectResponse(env.WORKOS_LOGOUT_REDIRECT, clearedCookie);
    }
  })
  .group("/api", (api) =>
    api
      .decorate("db", db)
      .get("/health", () => ({
        status: "ok",
        timestamp: new Date().toISOString(),
      }))
      .get("/session", (ctx) => {
        const auth = ctx.auth as AuthBindings;
        const { set } = ctx;
        if (!auth.user) {
          set.status = 401;
          return { user: null };
        }

        return {
          user: {
            id: auth.user.id,
            email: auth.user.email,
            firstName: auth.user.firstName,
            lastName: auth.user.lastName,
          },
          organizationId: auth.organizationId,
        };
      })
      .group("/units/:unitId", (unit) =>
        unit
          .get(
            "/command",
            async ({ params }) => {
              const command = await db.query.unitCommands.findFirst({
                where: (fields, { and, eq, inArray }) =>
                  and(
                    eq(fields.unitId, params.unitId),
                    inArray(fields.status, ["pending", "sent"]),
                  ),
                orderBy: (fields, { desc }) => desc(fields.sequenceNumber),
              });

              if (!command) {
                return { command: null };
              }

              return {
                command: {
                  id: command.id,
                  sequenceNumber: command.sequenceNumber,
                  type: command.commandType,
                  payload: command.payload,
                  expiresAt: command.expiresAt,
                  status: command.status,
                },
              };
            },
            {
              detail: {
                tags: ["Hardware"],
              },
            },
          )
          .post(
            "/telemetry",
            async ({ params, body, set }) => {
              const { tenantId, zoneId, recordedAt, payload, ...metrics } = body;

              const zoneExists = zoneId
                ? await db.query.zones.findFirst({
                    where: (fields, { eq }) =>
                      and(eq(fields.id, zoneId), eq(fields.tenantId, tenantId)),
                  })
                : null;

              if (zoneId && !zoneExists) {
                set.status = 404;
                return { error: "Zone not found for tenant" };
              }

              await db.insert(telemetryEvents).values({
                tenantId,
                unitId: params.unitId,
                zoneId: zoneId ?? null,
                recordedAt: recordedAt ? new Date(recordedAt) : new Date(),
                payload: payload ?? {},
                ...metrics,
              });

              await db
                .update(wateringUnits)
                .set({
                  lastHeartbeatAt: new Date(),
                  status: metrics.alertCode ? "alert" : "watering",
                })
                .where(eq(wateringUnits.id, params.unitId));

              return { ok: true };
            },
            {
              body: t.Object({
                tenantId: t.String({ format: "uuid" }),
                zoneId: t.Optional(t.String({ format: "uuid" })),
                recordedAt: t.Optional(t.String()),
                moisturePct: t.Optional(t.Number()),
                flowRateMlPerMin: t.Optional(t.Number()),
                voltageMv: t.Optional(t.Number()),
                alertCode: t.Optional(t.String()),
                payload: t.Optional(t.Record(t.String(), t.Any())),
              }),
              detail: {
                tags: ["Hardware"],
              },
            },
          ),
      )
      .post("/workos/webhook", async ({ request, set }) => {
        const signature = request.headers.get("workos-signature");

        if (!signature) {
          set.status = 400;
          return { error: "Missing WorkOS signature" };
        }

        const rawBody = await request.text();

        try {
          const event = await workos.webhooks.constructEvent({
            payload: rawBody,
            sigHeader: signature,
            secret: env.WORKOS_WEBHOOK_SECRET,
          });

          if (isOrganizationEvent(event)) {
            await upsertTenantFromOrganization(event.data);
          }

          return { received: true };
        } catch (unknownError) {
          set.status = 400;
          const detail =
            unknownError instanceof Error
              ? unknownError.message
              : "Unable to verify WorkOS webhook";
          return { error: "Invalid signature", detail };
        }
      }),
  );

type OrganizationPayload = Pick<Organization, "id" | "name">;

async function upsertTenantFromOrganization(org: OrganizationPayload) {
  if (!org.id || !org.name) {
    return;
  }

  const slug = slugify(org.name);

  await db
    .insert(tenants)
    .values({
      workosOrgId: org.id,
      name: org.name,
      slug,
    })
    .onConflictDoUpdate({
      target: tenants.workosOrgId,
      set: {
        name: org.name,
        slug,
        updatedAt: new Date(),
      },
    });
}

function slugify(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");
}

function isOrganizationEvent(event: Event): event is Extract<Event, { data: Organization }> {
  return event.event.startsWith("organization.");
}

interface AuthStatePayload {
  returnTo?: string;
}

function sanitizeReturnTo(candidate?: string) {
  if (!candidate) {
    return DEFAULT_RETURN_PATH;
  }

  if (!candidate.startsWith("/") || candidate.startsWith("//")) {
    return DEFAULT_RETURN_PATH;
  }

  return candidate;
}

function encodeState(state: AuthStatePayload) {
  return Buffer.from(JSON.stringify(state)).toString("base64url");
}

function decodeState(value?: string | null): AuthStatePayload | null {
  if (!value) {
    return null;
  }

  try {
    const decoded = Buffer.from(value, "base64url").toString("utf8");
    return JSON.parse(decoded) as AuthStatePayload;
  } catch {
    return null;
  }
}

function redirectResponse(location: string, cookie?: string) {
  const headers = new Headers({ Location: location });
  if (cookie) {
    headers.append("Set-Cookie", cookie);
  }

  return new Response(null, {
    status: 302,
    headers,
  });
}

export type App = typeof app;
export { app };
