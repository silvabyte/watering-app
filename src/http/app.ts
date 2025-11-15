import type { Event, Organization } from "@workos-inc/node";
import { swagger } from "@elysiajs/swagger";
import { Elysia, t } from "elysia";
import { and, eq } from "drizzle-orm";

import { db } from "../db/client";
import { tenants, telemetryEvents, wateringUnits } from "../db/schema";
import { env } from "../env";
import { workos } from "../workos";

const app = new Elysia({
  prefix: "/api",
})
  .use(
    swagger({
      documentation: {
        info: {
          title: "Watering App API",
          version: "0.1.0",
          description: "ElysiaJS + Treaty surface for fleet + hardware coordination.",
        },
      },
      path: "/docs",
      autoDarkMode: true,
    }),
  )
  .decorate("db", db)
  .get("/health", () => ({
    status: "ok",
    timestamp: new Date().toISOString(),
  }))
  .group("/units/:unitId", (unit) =>
    unit
      .get(
        "/command",
        async ({ params }) => {
          const command = await db.query.unitCommands.findFirst({
            where: (fields, { and, eq, inArray }) =>
              and(eq(fields.unitId, params.unitId), inArray(fields.status, ["pending", "sent"])),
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
        unknownError instanceof Error ? unknownError.message : "Unable to verify WorkOS webhook";
      return { error: "Invalid signature", detail };
    }
  });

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

export type App = typeof app;
export { app };
