export type CanvasTool =
  | "select"
  | "add-unit"
  | "draw-area"
  | "add-spots"
  | "draw-line"
  | "measure";

export type CanvasToolConfig = {
  id: CanvasTool;
  label: string;
  shortcut: string;
  icon: string; // lucide icon name
};

export const CANVAS_TOOLS: CanvasToolConfig[] = [
  { id: "select", label: "Select", shortcut: "V", icon: "MousePointer2" },
  { id: "add-unit", label: "Add Unit", shortcut: "U", icon: "Plus" },
  { id: "draw-area", label: "Draw Area", shortcut: "A", icon: "Pentagon" },
  { id: "add-spots", label: "Add Spots", shortcut: "S", icon: "CircleDot" },
  { id: "draw-line", label: "Draw Line", shortcut: "L", icon: "Spline" },
  { id: "measure", label: "Measure", shortcut: "M", icon: "Ruler" },
];

export type DrawingState = {
  isDrawing: boolean;
  currentPoints: Array<{ x: number; y: number }>;
  targetUnitId?: string;
  /** For spot zones, track the zone we're adding spots to */
  activeSpotZoneId?: string;
};
