import type { Event, Organization } from "@workos-inc/node";
import { cors } from "@elysiajs/cors";
import { swagger } from "@elysiajs/swagger";
import { Elysia, t } from "elysia";
import { and, eq } from "drizzle-orm";

import { db } from "../db/client";
import {
  tenants,
  telemetryEvents,
  wateringUnits,
  properties,
  type WateringUnit,
  type Zone,
} from "../db/schema";
import { env } from "../env";
import { workos } from "../workos";
import { authenticateRequest } from "./auth/request";
import {
  readSessionCookie,
  serializeEmptySessionCookie,
  serializeSessionCookie,
} from "./auth/session-cookie";
import { requireAuthContext, requireTenantContext } from "./context";
import { slugify } from "./tenant-scope";
import { listDiscoveredHardware, resolveSerialFromDiscovery } from "./hardware/discovery";

const DEFAULT_RETURN_PATH = "/";
const LOGIN_ERROR_PATH = "/login?reason=auth_failed";

const parsedFleetUrl = new URL(env.FLEET_APP_BASE_URL);
const cookieDomain = getCookieDomain(parsedFleetUrl);

type AuthenticateWithCodeOptions = Parameters<
  (typeof workos.userManagement)["authenticateWithCode"]
>[0];
interface WorkOsAuthResponse {
  sealedSession: string | null;
  user?: { id: string } | null;
  organizationId?: string | null;
  session?: { id?: string | null } | null;
}

const app = new Elysia()
  .use(
    cors({
      origin: env.FLEET_APP_BASE_URL,
      credentials: true,
    }),
  )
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
  .get(
    "/auth/workos/login",
    ({ query }) => {
      const returnTo = sanitizeReturnTo(query.returnTo);
      const authorizationUrl = workos.userManagement.getAuthorizationUrl({
        clientId: env.WORKOS_CLIENT_ID,
        redirectUri: env.WORKOS_REDIRECT_URI,
        provider: "authkit",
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
        const authenticateOptions: AuthenticateWithCodeOptions = {
          code: query.code,
          clientId: env.WORKOS_CLIENT_ID,
          session: {
            sealSession: true,
            cookiePassword: env.WORKOS_COOKIE_PASSWORD,
          },
        };

        const ipAddress = request.headers.get("x-forwarded-for");
        if (ipAddress) {
          authenticateOptions.ipAddress = ipAddress;
        }

        const userAgent = request.headers.get("user-agent");
        if (userAgent) {
          authenticateOptions.userAgent = userAgent;
        }

        console.info("[auth/callback] Authenticating with WorkOS", {
          hasCode: Boolean(query.code),
          redirectPath,
          hasIpAddress: Boolean(ipAddress),
          hasUserAgent: Boolean(userAgent),
        });

        const authResponse = (await workos.userManagement.authenticateWithCode(
          authenticateOptions,
        )) as WorkOsAuthResponse;

        if (!authResponse.sealedSession) {
          throw new Error("WorkOS did not return a sealed session");
        }

        const user = authResponse.user ?? null;
        if (!user) {
          throw new Error("WorkOS did not return a user");
        }

        console.info("[auth/callback] WorkOS authenticated session", {
          userId: user.id,
          organizationId: authResponse.organizationId,
          sessionId: authResponse.session?.id ?? null,
        });

        return redirectResponse(
          redirectPath,
          serializeSessionCookie(authResponse.sealedSession, cookieDomain),
        );
      } catch (unknownError) {
        const detail =
          unknownError instanceof Error
            ? { message: unknownError.message, stack: unknownError.stack }
            : { message: "Unknown error", raw: unknownError };
        console.error("[auth/callback] Failed to authenticate with WorkOS", {
          redirectPath,
          statePresent: Boolean(query.state),
          ...detail,
        });
        return redirectResponse(LOGIN_ERROR_PATH, serializeEmptySessionCookie(cookieDomain));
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
    const auth = await authenticateRequest(ctx.request);
    const { request } = ctx;
    const sessionData =
      auth.sealedSession ??
      readSessionCookie(request.headers.get("cookie")) ??
      readSessionCookie(request.headers.get("Cookie"));

    const clearedCookie = serializeEmptySessionCookie(cookieDomain);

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
      .get("/session", async (ctx) => {
        const auth = await authenticateRequest(ctx.request);

        const { set } = ctx;
        console.info("[/api/session] auth bindings", {
          hasUser: Boolean(auth.user),
          organizationId: auth.organizationId,
          sessionId: auth.sessionId,
        });
        if (!auth.user) {
          set.status = 401;
          return { user: null, organizationId: null };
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
      .get("/fleet", async (ctx) => {
        const tenantResult = await requireTenantContext({
          request: ctx.request,
          set: ctx.set,
          db,
        });
        if ("error" in tenantResult) {
          return tenantResult.error;
        }

        const { tenant } = tenantResult;

        const fleetProperties = await db.query.properties.findMany({
          where: (propertyTable, { eq }) => eq(propertyTable.tenantId, tenant.id),
          with: {
            wateringUnits: {
              with: {
                zones: true,
              },
            },
          },
          orderBy: (propertyTable, { asc }) => asc(propertyTable.createdAt),
        });

        return {
          tenant: {
            id: tenant.id,
            name: tenant.name,
            slug: tenant.slug,
          },
          properties: fleetProperties.map((property) => ({
            id: property.id,
            name: property.name,
            location: property.location,
            timezone: property.timezone,
            wateringUnits: property.wateringUnits.map(toFleetUnit),
          })),
        };
      })
      .post(
        "/properties",
        async ({ body, set, request }) => {
          const tenantResult = await requireTenantContext({
            request,
            set,
            db,
          });

          if ("error" in tenantResult) {
            return tenantResult.error;
          }

          const { tenant } = tenantResult;

          const trimmedName = body.name.trim();
          if (!trimmedName) {
            set.status = 400;
            return { error: "Property name is required" };
          }

          const location = normalizeOptionalText(body.location);
          const timezone = normalizeOptionalText(body.timezone) ?? "UTC";

          const inserted = await db
            .insert(properties)
            .values({
              tenantId: tenant.id,
              name: trimmedName,
              location,
              timezone,
            })
            .returning();

          const property = inserted.at(0);

          if (!property) {
            set.status = 500;
            return { error: "Unable to create property" };
          }

          return {
            property: {
              id: property.id,
              name: property.name,
              location: property.location,
              timezone: property.timezone,
              wateringUnits: [],
            },
          };
        },
        {
          body: t.Object({
            name: t.String({ minLength: 1 }),
            location: t.Optional(t.String()),
            timezone: t.Optional(t.String()),
          }),
        },
      )
      .post(
        "/properties/:propertyId/units",
        async ({ params, body, set, request }) => {
          const tenantResult = await requireTenantContext({
            request,
            set,
            db,
          });
          if ("error" in tenantResult) {
            return tenantResult.error;
          }

          const { tenant } = tenantResult;

          const property = await db.query.properties.findFirst({
            where: (fields, { and, eq }) =>
              and(eq(fields.id, params.propertyId), eq(fields.tenantId, tenant.id)),
          });

          if (!property) {
            set.status = 404;
            return { error: "Property not found" };
          }

          const trimmedLabel = body.label.trim();
          if (!trimmedLabel) {
            set.status = 400;
            return { error: "Unit label is required" };
          }

          const inserted = await db
            .insert(wateringUnits)
            .values({
              tenantId: tenant.id,
              propertyId: property.id,
              label: trimmedLabel,
              status: "idle",
              lifecycle: "planned",
              serialNumber: null,
            })
            .returning();

          const created = inserted.at(0);

          if (!created) {
            set.status = 500;
            return { error: "Unable to create watering unit" };
          }

          const hydratedUnit = await db.query.wateringUnits.findFirst({
            where: (fields, { eq }) => eq(fields.id, created.id),
            with: {
              zones: true,
            },
          });

          if (!hydratedUnit) {
            set.status = 500;
            return { error: "Unable to load created unit" };
          }

          return {
            unit: toFleetUnit(hydratedUnit),
            propertyId: property.id,
          };
        },
        {
          body: t.Object({
            label: t.String({ minLength: 1 }),
          }),
        },
      )
      .get("/hardware/discover", async ({ request, set }) => {
        const authResult = await requireAuthContext({ request, set });
        if ("error" in authResult) {
          return authResult.error;
        }

        return {
          devices: listDiscoveredHardware(),
        };
      })
      .group("/units/:unitId", (unit) =>
        unit
          .get(
            "/command",
            async ({ params, request, set }) => {
              const hardwareError = authorizeHardwareRequest(request, set);
              if (hardwareError) {
                return hardwareError;
              }

              const unitRecord = await db.query.wateringUnits.findFirst({
                where: (fields, { eq }) => eq(fields.id, params.unitId),
                columns: {
                  id: true,
                  tenantId: true,
                },
              });

              if (!unitRecord) {
                set.status = 404;
                return { error: "Unit not found" };
              }

              const command = await db.query.unitCommands.findFirst({
                where: (fields, { and, eq, inArray }) =>
                  and(
                    eq(fields.unitId, unitRecord.id),
                    eq(fields.tenantId, unitRecord.tenantId),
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
            async ({ params, body, set, request }) => {
              const hardwareError = authorizeHardwareRequest(request, set);
              if (hardwareError) {
                return hardwareError;
              }

              const unitRecord = await db.query.wateringUnits.findFirst({
                where: (fields, { eq }) => eq(fields.id, params.unitId),
                columns: {
                  id: true,
                  tenantId: true,
                },
              });

              if (!unitRecord) {
                set.status = 404;
                return { error: "Unit not found" };
              }

              const zoneId = body.zoneId;
              const zoneRecord = zoneId
                ? await db.query.zones.findFirst({
                    where: (fields, { and, eq }) =>
                      and(eq(fields.id, zoneId), eq(fields.tenantId, unitRecord.tenantId)),
                    columns: { id: true },
                  })
                : null;

              if (zoneId && !zoneRecord) {
                set.status = 404;
                return { error: "Zone not found for tenant" };
              }

              const recordedAt = body.recordedAt ? new Date(body.recordedAt) : new Date();

              await db.insert(telemetryEvents).values({
                tenantId: unitRecord.tenantId,
                unitId: unitRecord.id,
                zoneId: zoneRecord?.id ?? null,
                recordedAt,
                payload: body.payload ?? {},
                moisturePct: body.moisturePct,
                flowRateMlPerMin: body.flowRateMlPerMin,
                voltageMv: body.voltageMv,
                alertCode: body.alertCode,
              });

              await db
                .update(wateringUnits)
                .set({
                  lastHeartbeatAt: new Date(),
                  status: body.alertCode ? "alert" : "watering",
                })
                .where(eq(wateringUnits.id, unitRecord.id));

              return { ok: true };
            },
            {
              body: t.Object({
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
          )
          .post(
            "/activate",
            async ({ params, body, set, request }) => {
              const tenantResult = await requireTenantContext({
                request,
                set,
                db,
              });
              if ("error" in tenantResult) {
                return tenantResult.error;
              }

              const { tenant } = tenantResult;

              const unitRecord = await db.query.wateringUnits.findFirst({
                where: (fields, { and, eq }) =>
                  and(eq(fields.id, params.unitId), eq(fields.tenantId, tenant.id)),
              });

              if (!unitRecord) {
                set.status = 404;
                return { error: "Unit not found" };
              }

              if (unitRecord.lifecycle === "live") {
                set.status = 409;
                return { error: "Unit already live" };
              }

              const resolvedSerial =
                body.serialNumber ??
                (body.discoveredUnitId ? resolveSerialFromDiscovery(body.discoveredUnitId) : null);

              if (!resolvedSerial) {
                set.status = 400;
                return { error: "serialNumber required to activate unit" };
              }

              await db
                .update(wateringUnits)
                .set({
                  lifecycle: "live",
                  serialNumber: resolvedSerial,
                  updatedAt: new Date(),
                })
                .where(
                  and(eq(wateringUnits.id, params.unitId), eq(wateringUnits.tenantId, tenant.id)),
                );

              const hydratedUnit = await db.query.wateringUnits.findFirst({
                where: (fields, { eq }) => eq(fields.id, params.unitId),
                with: {
                  zones: true,
                },
              });

              if (!hydratedUnit) {
                set.status = 500;
                return { error: "Unable to hydrate updated unit" };
              }

              return {
                unit: toFleetUnit(hydratedUnit),
              };
            },
            {
              body: t.Object({
                serialNumber: t.Optional(t.String()),
                discoveredUnitId: t.Optional(t.String()),
              }),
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
        } catch (unknownError: unknown) {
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

function authorizeHardwareRequest(request: Request, set: { status?: number | string }) {
  const header = request.headers.get("authorization") ?? "";
  const [scheme, token] = header.split(" ");
  if (scheme !== "Bearer" || token !== env.HARDWARE_API_TOKEN) {
    set.status = 401;
    return { error: "Unauthorized hardware request" };
  }

  return null;
}

function toFleetUnit(unit: WateringUnit & { zones: Zone[] }) {
  return {
    id: unit.id,
    label: unit.label,
    propertyId: unit.propertyId,
    status: unit.status,
    lifecycle: unit.lifecycle,
    serialNumber: unit.serialNumber,
    lastHeartbeatAt: unit.lastHeartbeatAt,
    zones: unit.zones.map((zone) => ({
      id: zone.id,
      name: zone.name,
      flowRateMlPerMin: zone.flowRateMlPerMin,
      targetMoisturePct: zone.targetMoisturePct,
      sequence: zone.sequence,
      isActive: zone.isActive,
    })),
  };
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
  const resolvedLocation = resolveRedirectLocation(location);
  const headers = new Headers({ Location: resolvedLocation });
  if (cookie) {
    headers.append("Set-Cookie", cookie);
  }

  return new Response(null, {
    status: 302,
    headers,
  });
}

function resolveRedirectLocation(destination: string) {
  if (destination.startsWith("/")) {
    const base = env.FLEET_APP_BASE_URL.replace(/\/$/, "");
    return `${base}${destination}`;
  }
  return destination;
}

function normalizeOptionalText(value?: string | null) {
  if (typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function getCookieDomain(parsedUrl: URL) {
  const host = parsedUrl.hostname;
  if (!host.includes(".") || host === "localhost") {
    return undefined;
  }
  return host;
}

export type App = typeof app;
export { app };
