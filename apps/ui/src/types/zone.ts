import type { Point } from "./pattern";

export type ZoneType = "area" | "spot" | "line";

// Days of week (0 = Sunday, 6 = Saturday)
export type DayOfWeek = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type WateringSchedule = {
  enabled: boolean;
  /** Start time in 24h format, e.g., "06:00" */
  startTime: string;
  /** Duration in minutes */
  duration: number;
  /** Days of week to water (0 = Sunday, 6 = Saturday) */
  daysOfWeek: DayOfWeek[];
};

export const DEFAULT_WATERING_SCHEDULE: WateringSchedule = {
  enabled: false,
  startTime: "06:00",
  duration: 10,
  daysOfWeek: [0, 1, 2, 3, 4, 5, 6], // Daily
};

export type BaseZone = {
  id: string;
  name: string;
  enabled: boolean;
  /** Color index for visual distinction (0-9) */
  colorIndex: number;
  schedule: WateringSchedule;
};

export interface AreaZone extends BaseZone {
  type: "area";
  /** Polygon vertices relative to unit position */
  points: Point[];
}

export interface SpotZone extends BaseZone {
  type: "spot";
  /** Target spots with individual radius */
  targets: Array<Point & { radius: number }>;
}

export interface LineZone extends BaseZone {
  type: "line";
  /** Path points defining the line */
  path: Point[];
  /** Width of the watering line */
  width: number;
}

export type Zone = AreaZone | SpotZone | LineZone;

// Palette of distinct zone colors (10 colors)
export const ZONE_COLORS: Array<{
  fill: string;
  stroke: string;
  name: string;
}> = [
  { fill: "rgba(59, 130, 246, 0.3)", stroke: "#3b82f6", name: "Blue" },
  { fill: "rgba(34, 197, 94, 0.3)", stroke: "#22c55e", name: "Green" },
  { fill: "rgba(249, 115, 22, 0.3)", stroke: "#f97316", name: "Orange" },
  { fill: "rgba(168, 85, 247, 0.3)", stroke: "#a855f7", name: "Purple" },
  { fill: "rgba(236, 72, 153, 0.3)", stroke: "#ec4899", name: "Pink" },
  { fill: "rgba(20, 184, 166, 0.3)", stroke: "#14b8a6", name: "Teal" },
  { fill: "rgba(245, 158, 11, 0.3)", stroke: "#f59e0b", name: "Amber" },
  { fill: "rgba(239, 68, 68, 0.3)", stroke: "#ef4444", name: "Red" },
  { fill: "rgba(99, 102, 241, 0.3)", stroke: "#6366f1", name: "Indigo" },
  { fill: "rgba(132, 204, 22, 0.3)", stroke: "#84cc16", name: "Lime" },
];

/** Get color for a zone by its colorIndex */
export function getZoneColor(colorIndex: number | undefined): {
  fill: string;
  stroke: string;
  name: string;
} {
  const index = colorIndex ?? 0;
  // ZONE_COLORS has 10 items so modulo always gives valid index
  // biome-ignore lint/style/noNonNullAssertion: array has guaranteed length
  return ZONE_COLORS[index % ZONE_COLORS.length]!;
}
