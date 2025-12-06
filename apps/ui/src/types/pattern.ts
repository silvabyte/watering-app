export type PatternType = 'area' | 'spot' | 'line';

export interface Point {
  x: number;
  y: number;
}

export interface BasePattern {
  id: string;
  name: string;
  enabled: boolean;
}

export interface AreaPattern extends BasePattern {
  type: 'area';
  /** Polygon vertices relative to unit position */
  points: Point[];
}

export interface SpotPattern extends BasePattern {
  type: 'spot';
  /** Target spots with individual radius */
  targets: Array<Point & { radius: number }>;
}

export interface LinePattern extends BasePattern {
  type: 'line';
  /** Path points defining the line */
  path: Point[];
  /** Width of the watering line */
  width: number;
}

export type WateringPattern = AreaPattern | SpotPattern | LinePattern;

// Pattern colors (fixed per type)
export const PATTERN_COLORS: Record<PatternType, { fill: string; stroke: string }> = {
  area: { fill: 'rgba(59, 130, 246, 0.3)', stroke: '#3b82f6' },   // blue
  spot: { fill: 'rgba(34, 197, 94, 0.3)', stroke: '#22c55e' },    // green
  line: { fill: 'rgba(249, 115, 22, 0.3)', stroke: '#f97316' },   // orange
};
