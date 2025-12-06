import { makeAutoObservable } from 'mobx';
import type { CanvasTool, DrawingState, Point } from '@/types';
import type { RootStore } from './RootStore';

export class CanvasStore {
  rootStore: RootStore;
  
  selectedTool: CanvasTool = 'select';
  selectedUnitId: string | null = null;
  selectedPatternId: string | null = null;
  
  drawingState: DrawingState = {
    isDrawing: false,
    currentPoints: [],
    targetUnitId: undefined,
  };

  constructor(rootStore: RootStore) {
    this.rootStore = rootStore;
    makeAutoObservable(this, { rootStore: false });
  }

  // Grid settings come from current property's canvas state
  get gridEnabled(): boolean {
    return this.rootStore.propertyStore.currentProperty?.canvasState.gridEnabled ?? true;
  }

  get snapToGrid(): boolean {
    return this.rootStore.propertyStore.currentProperty?.canvasState.snapToGrid ?? true;
  }

  get gridSize(): number {
    return this.rootStore.propertyStore.currentProperty?.canvasState.gridSize ?? 10;
  }

  setTool(tool: CanvasTool): void {
    this.selectedTool = tool;
    this.cancelDrawing();
  }

  selectUnit(unitId: string | null): void {
    this.selectedUnitId = unitId;
    this.selectedPatternId = null;
  }

  selectPattern(patternId: string | null): void {
    this.selectedPatternId = patternId;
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
  startDrawing(targetUnitId?: string): void {
    this.drawingState = {
      isDrawing: true,
      currentPoints: [],
      targetUnitId,
    };
  }

  addDrawingPoint(point: Point): void {
    if (this.drawingState.isDrawing) {
      // Snap to grid if enabled
      const snappedPoint = this.snapToGrid ? this.snapPoint(point) : point;
      this.drawingState.currentPoints.push(snappedPoint);
    }
  }

  cancelDrawing(): void {
    this.drawingState = {
      isDrawing: false,
      currentPoints: [],
      targetUnitId: undefined,
    };
  }

  finishDrawing(): Point[] {
    const points = [...this.drawingState.currentPoints];
    this.cancelDrawing();
    return points;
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
