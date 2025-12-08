export type Viewport = {
  x: number;
  y: number;
  zoom: number;
};

export type CanvasState = {
  viewport: Viewport;
  gridEnabled: boolean;
  snapToGrid: boolean;
  gridSize: number; // in user's preferred units (feet or meters)
};

export type Property = {
  id: string;
  organizationId: string;
  name: string;
  canvasState: CanvasState;
  createdAt: string;
  updatedAt: string;
};

export const DEFAULT_CANVAS_STATE: CanvasState = {
  viewport: { x: 0, y: 0, zoom: 1 },
  gridEnabled: true,
  snapToGrid: true,
  gridSize: 10, // 10ft or 10m grid
};
