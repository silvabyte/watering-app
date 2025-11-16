import {
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

export const unitStatusEnum = pgEnum("unit_status", ["idle", "watering", "alert", "unreachable"]);
export const unitLifecycleEnum = pgEnum("unit_lifecycle", ["planned", "live"]);
export const commandStatusEnum = pgEnum("command_status", [
  "pending",
  "sent",
  "acknowledged",
  "expired",
  "cancelled",
]);
export const commandTypeEnum = pgEnum("command_type", [
  "START_WATERING",
  "STOP_WATERING",
  "SYNC_PROFILE",
]);

export const tenants = pgTable(
  "tenants",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    workosOrgId: text("workos_org_id").notNull(),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("tenants_workos_org_idx").on(table.workosOrgId),
    uniqueIndex("tenants_slug_idx").on(table.slug),
  ],
);

export const properties = pgTable(
  "properties",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    location: text("location"),
    timezone: text("timezone").default("UTC").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("properties_tenant_idx").on(table.tenantId)],
);

export const wateringUnits = pgTable(
  "watering_units",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    propertyId: uuid("property_id")
      .notNull()
      .references(() => properties.id, { onDelete: "cascade" }),
    label: text("label").notNull(),
    serialNumber: text("serial_number"),
    status: unitStatusEnum("status").default("idle").notNull(),
    lifecycle: unitLifecycleEnum("lifecycle").default("planned").notNull(),
    firmwareVersion: text("firmware_version"),
    lastHeartbeatAt: timestamp("last_heartbeat_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("watering_units_tenant_idx").on(table.tenantId),
    index("watering_units_property_idx").on(table.propertyId),
    uniqueIndex("watering_units_serial_idx").on(table.serialNumber),
  ],
);

export const zones = pgTable(
  "zones",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    unitId: uuid("unit_id")
      .notNull()
      .references(() => wateringUnits.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    flowRateMlPerMin: integer("flow_rate_ml_per_min").notNull().default(0),
    targetMoisturePct: smallint("target_moisture_pct").notNull().default(40),
    sequence: smallint("sequence").notNull().default(1),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("zones_unit_idx").on(table.unitId),
    index("zones_tenant_idx").on(table.tenantId),
  ],
);

export const telemetryEvents = pgTable(
  "telemetry_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    unitId: uuid("unit_id")
      .notNull()
      .references(() => wateringUnits.id, { onDelete: "cascade" }),
    zoneId: uuid("zone_id").references(() => zones.id, { onDelete: "set null" }),
    recordedAt: timestamp("recorded_at", { withTimezone: true }).notNull(),
    moisturePct: smallint("moisture_pct"),
    flowRateMlPerMin: integer("flow_rate_ml_per_min"),
    voltageMv: integer("voltage_mv"),
    alertCode: text("alert_code"),
    payload: jsonb("payload").$type<Record<string, unknown>>().notNull().default({}),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("telemetry_unit_idx").on(table.unitId),
    index("telemetry_zone_idx").on(table.zoneId),
    index("telemetry_tenant_idx").on(table.tenantId),
  ],
);

export const unitCommands = pgTable(
  "unit_commands",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    unitId: uuid("unit_id")
      .notNull()
      .references(() => wateringUnits.id, { onDelete: "cascade" }),
    sequenceNumber: integer("sequence_number").notNull(),
    commandType: commandTypeEnum("command_type").notNull(),
    payload: jsonb("payload").$type<Record<string, unknown>>().notNull(),
    status: commandStatusEnum("status").default("pending").notNull(),
    issuedByUserId: text("issued_by_user_id"),
    issuedByEmail: text("issued_by_email"),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    acknowledgedAt: timestamp("acknowledged_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("unit_commands_unit_sequence_idx").on(table.unitId, table.sequenceNumber),
    index("unit_commands_tenant_idx").on(table.tenantId),
  ],
);

export const tenantRelations = relations(tenants, ({ many }) => ({
  properties: many(properties),
  wateringUnits: many(wateringUnits),
}));

export const propertyRelations = relations(properties, ({ one, many }) => ({
  tenant: one(tenants, {
    fields: [properties.tenantId],
    references: [tenants.id],
  }),
  wateringUnits: many(wateringUnits),
}));

export const wateringUnitRelations = relations(wateringUnits, ({ one, many }) => ({
  tenant: one(tenants, {
    fields: [wateringUnits.tenantId],
    references: [tenants.id],
  }),
  property: one(properties, {
    fields: [wateringUnits.propertyId],
    references: [properties.id],
  }),
  zones: many(zones),
  telemetryEvents: many(telemetryEvents),
  commands: many(unitCommands),
}));

export const zoneRelations = relations(zones, ({ one, many }) => ({
  tenant: one(tenants, {
    fields: [zones.tenantId],
    references: [tenants.id],
  }),
  unit: one(wateringUnits, {
    fields: [zones.unitId],
    references: [wateringUnits.id],
  }),
  telemetryEvents: many(telemetryEvents),
}));

export const telemetryRelations = relations(telemetryEvents, ({ one }) => ({
  tenant: one(tenants, {
    fields: [telemetryEvents.tenantId],
    references: [tenants.id],
  }),
  unit: one(wateringUnits, {
    fields: [telemetryEvents.unitId],
    references: [wateringUnits.id],
  }),
  zone: one(zones, {
    fields: [telemetryEvents.zoneId],
    references: [zones.id],
  }),
}));

export const commandRelations = relations(unitCommands, ({ one }) => ({
  tenant: one(tenants, {
    fields: [unitCommands.tenantId],
    references: [tenants.id],
  }),
  unit: one(wateringUnits, {
    fields: [unitCommands.unitId],
    references: [wateringUnits.id],
  }),
}));

export type Tenant = typeof tenants.$inferSelect;
export type Property = typeof properties.$inferSelect;
export type WateringUnit = typeof wateringUnits.$inferSelect;
export type Zone = typeof zones.$inferSelect;
export type TelemetryEvent = typeof telemetryEvents.$inferSelect;
export type UnitCommand = typeof unitCommands.$inferSelect;
