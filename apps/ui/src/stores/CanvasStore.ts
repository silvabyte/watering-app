import { makeAutoObservable } from "mobx";
import type { CanvasTool, Point } from "@/types";
import type { RootStore } from "./RootStore";

export class CanvasStore {
  rootStore: RootStore;

  selectedTool: CanvasTool = "select";
  selectedUnitId: string | null = null;
  selectedZoneId: string | null = null;

  // Drawing state - individual observable properties for fine-grained reactivity
  isDrawing = false;
  currentPoints: Point[] = [];
  targetUnitId: string | undefined = undefined;
  activeSpotZoneId: string | undefined = undefined;

  // Mouse position for drawing preview
  mousePosition: Point | null = null;

  constructor(rootStore: RootStore) {
    this.rootStore = rootStore;
    makeAutoObservable(this, { rootStore: false });
  }

  // Grid settings come from current property's canvas state
  get gridEnabled(): boolean {
    return (
      this.rootStore.propertyStore.currentProperty?.canvasState.gridEnabled ??
      true
    );
  }

  get snapToGrid(): boolean {
    return (
      this.rootStore.propertyStore.currentProperty?.canvasState.snapToGrid ??
      true
    );
  }

  get gridSize(): number {
    return (
      this.rootStore.propertyStore.currentProperty?.canvasState.gridSize ?? 10
    );
  }

  setTool(tool: CanvasTool): void {
    this.selectedTool = tool;
    this.cancelDrawing();
  }

  selectUnit(unitId: string | null): void {
    this.selectedUnitId = unitId;
    this.selectedZoneId = null;
  }

  selectZone(zoneId: string | null): void {
    this.selectedZoneId = zoneId;
  }

  toggleGrid(): void {
    const property = this.rootStore.propertyStore.currentProperty;
    if (property) {
      this.rootStore.propertyStore.updateCanvasState(property.id, {
        gridEnabled: !property.canvasState.gridEnabled,
      });
    }
  }

  toggleSnapToGrid(): void {
    const property = this.rootStore.propertyStore.currentProperty;
    if (property) {
      this.rootStore.propertyStore.updateCanvasState(property.id, {
        snapToGrid: !property.canvasState.snapToGrid,
      });
    }
  }

  // Drawing state management
  startDrawing(unitId?: string, spotZoneId?: string): void {
    this.isDrawing = true;
    this.currentPoints = [];
    this.targetUnitId = unitId;
    this.activeSpotZoneId = spotZoneId;
  }

  addDrawingPoint(point: Point): void {
    if (this.isDrawing) {
      // Snap to grid if enabled
      const snappedPoint = this.snapToGrid ? this.snapPoint(point) : point;
      this.currentPoints.push(snappedPoint);
    }
  }

  cancelDrawing(): void {
    this.isDrawing = false;
    this.currentPoints = [];
    this.targetUnitId = undefined;
    this.activeSpotZoneId = undefined;
  }

  finishDrawing(): Point[] {
    const points = [...this.currentPoints];
    this.cancelDrawing();
    return points;
  }

  setMousePosition(position: Point | null): void {
    this.mousePosition = position;
  }

  snapPoint(point: Point): Point {
    const size = this.gridSize;
    return {
      x: Math.round(point.x / size) * size,
      y: Math.round(point.y / size) * size,
    };
  }

  // Serialization (minimal - most state is ephemeral)
  toJSON(): object {
    return {
      selectedTool: this.selectedTool,
    };
  }

  fromJSON(data: { selectedTool?: CanvasTool }): void {
    if (data.selectedTool) {
      this.selectedTool = data.selectedTool;
    }
  }
}
