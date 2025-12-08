import type { Point } from "./pattern";
import type { Zone } from "./zone";

export type UnitStatus = "planned" | "active" | "offline" | "error";

export type Unit = {
  id: string;
  propertyId: string;
  name: string;
  position: Point;
  status: UnitStatus;
  /** Hardware device ID when linked */
  hardwareId?: string;
  /** Coverage radius in user's preferred units (default 30ft) */
  coverageRadius: number;
  /** Watering zones belonging to this unit */
  zones: Zone[];
  createdAt: string;
  updatedAt: string;
};

export const DEFAULT_COVERAGE_RADIUS = 30; // 30 feet

// Status badge colors
export const UNIT_STATUS_COLORS: Record<
  UnitStatus,
  { bg: string; text: string }
> = {
  planned: { bg: "bg-slate-100", text: "text-slate-600" },
  active: { bg: "bg-green-100", text: "text-green-700" },
  offline: { bg: "bg-yellow-100", text: "text-yellow-700" },
  error: { bg: "bg-red-100", text: "text-red-700" },
};
