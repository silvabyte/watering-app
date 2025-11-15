CREATE TYPE "public"."command_status" AS ENUM('pending', 'sent', 'acknowledged', 'expired', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."command_type" AS ENUM('START_WATERING', 'STOP_WATERING', 'SYNC_PROFILE');--> statement-breakpoint
CREATE TYPE "public"."unit_status" AS ENUM('idle', 'watering', 'alert', 'unreachable');--> statement-breakpoint
CREATE TABLE "properties" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"name" text NOT NULL,
	"location" text,
	"timezone" text DEFAULT 'UTC' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "telemetry_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"unit_id" uuid NOT NULL,
	"zone_id" uuid,
	"recorded_at" timestamp with time zone NOT NULL,
	"moisture_pct" smallint,
	"flow_rate_ml_per_min" integer,
	"voltage_mv" integer,
	"alert_code" text,
	"payload" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tenants" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workos_org_id" text NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "unit_commands" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"unit_id" uuid NOT NULL,
	"sequence_number" integer NOT NULL,
	"command_type" "command_type" NOT NULL,
	"payload" jsonb NOT NULL,
	"status" "command_status" DEFAULT 'pending' NOT NULL,
	"issued_by_user_id" text,
	"issued_by_email" text,
	"expires_at" timestamp with time zone,
	"acknowledged_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "watering_units" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"property_id" uuid NOT NULL,
	"label" text NOT NULL,
	"serial_number" text NOT NULL,
	"status" "unit_status" DEFAULT 'idle' NOT NULL,
	"firmware_version" text,
	"last_heartbeat_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "zones" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"unit_id" uuid NOT NULL,
	"name" text NOT NULL,
	"flow_rate_ml_per_min" integer DEFAULT 0 NOT NULL,
	"target_moisture_pct" smallint DEFAULT 40 NOT NULL,
	"sequence" smallint DEFAULT 1 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "properties" ADD CONSTRAINT "properties_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "telemetry_events" ADD CONSTRAINT "telemetry_events_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "telemetry_events" ADD CONSTRAINT "telemetry_events_unit_id_watering_units_id_fk" FOREIGN KEY ("unit_id") REFERENCES "public"."watering_units"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "telemetry_events" ADD CONSTRAINT "telemetry_events_zone_id_zones_id_fk" FOREIGN KEY ("zone_id") REFERENCES "public"."zones"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "unit_commands" ADD CONSTRAINT "unit_commands_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "unit_commands" ADD CONSTRAINT "unit_commands_unit_id_watering_units_id_fk" FOREIGN KEY ("unit_id") REFERENCES "public"."watering_units"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "watering_units" ADD CONSTRAINT "watering_units_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "watering_units" ADD CONSTRAINT "watering_units_property_id_properties_id_fk" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "zones" ADD CONSTRAINT "zones_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "zones" ADD CONSTRAINT "zones_unit_id_watering_units_id_fk" FOREIGN KEY ("unit_id") REFERENCES "public"."watering_units"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "properties_tenant_idx" ON "properties" USING btree ("tenant_id");--> statement-breakpoint
CREATE INDEX "telemetry_unit_idx" ON "telemetry_events" USING btree ("unit_id");--> statement-breakpoint
CREATE INDEX "telemetry_zone_idx" ON "telemetry_events" USING btree ("zone_id");--> statement-breakpoint
CREATE INDEX "telemetry_tenant_idx" ON "telemetry_events" USING btree ("tenant_id");--> statement-breakpoint
CREATE UNIQUE INDEX "tenants_workos_org_idx" ON "tenants" USING btree ("workos_org_id");--> statement-breakpoint
CREATE UNIQUE INDEX "tenants_slug_idx" ON "tenants" USING btree ("slug");--> statement-breakpoint
CREATE UNIQUE INDEX "unit_commands_unit_sequence_idx" ON "unit_commands" USING btree ("unit_id","sequence_number");--> statement-breakpoint
CREATE INDEX "unit_commands_tenant_idx" ON "unit_commands" USING btree ("tenant_id");--> statement-breakpoint
CREATE INDEX "watering_units_tenant_idx" ON "watering_units" USING btree ("tenant_id");--> statement-breakpoint
CREATE INDEX "watering_units_property_idx" ON "watering_units" USING btree ("property_id");--> statement-breakpoint
CREATE UNIQUE INDEX "watering_units_serial_idx" ON "watering_units" USING btree ("serial_number");--> statement-breakpoint
CREATE INDEX "zones_unit_idx" ON "zones" USING btree ("unit_id");--> statement-breakpoint
CREATE INDEX "zones_tenant_idx" ON "zones" USING btree ("tenant_id");
