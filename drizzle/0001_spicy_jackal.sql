CREATE TYPE "public"."unit_lifecycle" AS ENUM('planned', 'live');--> statement-breakpoint
ALTER TABLE "watering_units" ADD COLUMN "lifecycle" "unit_lifecycle" DEFAULT 'planned' NOT NULL;