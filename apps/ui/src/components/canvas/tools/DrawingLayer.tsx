import { Panel, useReactFlow } from "@xyflow/react";
import { observer } from "mobx-react-lite";
import { useEffect } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { getRootStore } from "@/stores";
import {
  type AreaZone,
  DEFAULT_WATERING_SCHEDULE,
  getZoneColor,
  type LineZone,
  type Point,
  type SpotZone,
  type Zone,
} from "@/types";

const DEFAULT_SPOT_RADIUS = 5;
const DEFAULT_LINE_WIDTH = 3;

type UnitStore = ReturnType<typeof getRootStore>["unitStore"];
type CanvasStore = ReturnType<typeof getRootStore>["canvasStore"];

type AddSpotToExistingZoneParams = {
  unitStore: UnitStore;
  unitId: string;
  zoneId: string;
  zones: Zone[];
  position: Point;
};

function addSpotToExistingZone({
  unitStore,
  unitId,
  zoneId,
  zones,
  position,
}: AddSpotToExistingZoneParams): void {
  const spotZone = zones.find((z) => z.id === zoneId) as SpotZone | undefined;
  if (!(spotZone && spotZone.type === "spot")) {
    return;
  }
  const updatedTargets = [
    ...spotZone.targets,
    { ...position, radius: DEFAULT_SPOT_RADIUS },
  ];
  unitStore.updateZone(unitId, zoneId, {
    targets: updatedTargets,
  } as Partial<SpotZone>);
}

type CreateNewSpotZoneParams = {
  unitStore: UnitStore;
  canvasStore: CanvasStore;
  unitId: string;
  zoneCount: number;
  position: Point;
};

function createNewSpotZone({
  unitStore,
  canvasStore,
  unitId,
  zoneCount,
  position,
}: CreateNewSpotZoneParams): void {
  const colorIndex = unitStore.getNextColorIndex(unitId);
  const newZoneId = crypto.randomUUID();
  const spotZone: SpotZone = {
    id: newZoneId,
    name: `Spots ${zoneCount + 1}`,
    type: "spot",
    enabled: true,
    colorIndex,
    schedule: { ...DEFAULT_WATERING_SCHEDULE },
    targets: [{ ...position, radius: DEFAULT_SPOT_RADIUS }],
  };
  unitStore.addZone(unitId, spotZone);
  canvasStore.startDrawing(unitId, newZoneId);
  toast.info("Spot added. Click to add more, press Escape when done.");
}

export const DrawingLayer = observer(function DrawingLayer() {
  const { canvasStore, unitStore, uiStore } = getRootStore();
  const reactFlowInstance = useReactFlow();

  // All state comes from MobX stores - no React state
  const {
    selectedTool,
    isDrawing,
    currentPoints,
    targetUnitId,
    mousePosition,
  } = canvasStore;

  const isDrawingTool = ["draw-area", "add-spots", "draw-line"].includes(
    selectedTool
  );

  // Track mouse position for preview
  useEffect(() => {
    if (!isDrawingTool) {
      return;
    }

    const handleMouseMove = (e: MouseEvent) => {
      const flowPosition = reactFlowInstance.screenToFlowPosition({
        x: e.clientX,
        y: e.clientY,
      });
      const snapped = canvasStore.snapToGrid
        ? canvasStore.snapPoint(flowPosition)
        : flowPosition;
      canvasStore.setMousePosition(snapped);
    };

    window.addEventListener("mousemove", handleMouseMove);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      canvasStore.setMousePosition(null);
    };
  }, [isDrawingTool, reactFlowInstance, canvasStore]);

  // Cancel drawing on escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isDrawing) {
        canvasStore.cancelDrawing();
        canvasStore.setTool("select");
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isDrawing, canvasStore]);

  // Handle canvas click for area/line drawing
  const handleCanvasClick = (event: React.MouseEvent) => {
    if ((event.target as HTMLElement).closest(".react-flow__node")) {
      return;
    }

    const selectedUnitId = canvasStore.selectedUnitId;
    if (!selectedUnitId) {
      toast.error("Select a unit first to add zones");
      canvasStore.setTool("select");
      return;
    }

    const unit = unitStore.getUnit(selectedUnitId);
    if (!unit) {
      return;
    }

    const flowPosition = reactFlowInstance.screenToFlowPosition({
      x: event.clientX,
      y: event.clientY,
    });

    const snappedPosition = canvasStore.snapToGrid
      ? canvasStore.snapPoint(flowPosition)
      : flowPosition;

    const relativePosition = {
      x: snappedPosition.x - unit.position.x,
      y: snappedPosition.y - unit.position.y,
    };

    if (canvasStore.isDrawing) {
      canvasStore.addDrawingPoint(relativePosition);
    } else {
      canvasStore.startDrawing(selectedUnitId);
      canvasStore.addDrawingPoint(relativePosition);
    }
  };

  // Handle double-click to finish area/line drawing
  const handleDoubleClick = () => {
    if (!(canvasStore.isDrawing && canvasStore.targetUnitId)) {
      return;
    }

    const points = canvasStore.finishDrawing();

    if (points.length < 2) {
      toast.error("Need at least 2 points");
      return;
    }

    const unitId = canvasStore.targetUnitId;
    const unit = unitStore.getUnit(unitId);
    const zoneCount = (unit?.zones ?? []).length;
    const colorIndex = unitStore.getNextColorIndex(unitId);

    if (selectedTool === "draw-area") {
      if (points.length < 3) {
        toast.error("Need at least 3 points for an area");
        return;
      }
      const zone: AreaZone = {
        id: crypto.randomUUID(),
        name: `Area ${zoneCount + 1}`,
        type: "area",
        enabled: true,
        colorIndex,
        schedule: { ...DEFAULT_WATERING_SCHEDULE },
        points,
      };
      unitStore.addZone(unitId, zone);
      toast.success("Area zone created");
    } else if (selectedTool === "draw-line") {
      const zone: LineZone = {
        id: crypto.randomUUID(),
        name: `Line ${zoneCount + 1}`,
        type: "line",
        enabled: true,
        colorIndex,
        schedule: { ...DEFAULT_WATERING_SCHEDULE },
        path: points,
        width: DEFAULT_LINE_WIDTH,
      };
      unitStore.addZone(unitId, zone);
      toast.success("Line zone created");
    }

    canvasStore.setTool("select");
    uiStore.openPanel("unit-config");
  };

  // Handle spot clicks - each click adds a spot
  const handleSpotClick = (event: React.MouseEvent) => {
    if (selectedTool !== "add-spots") {
      return;
    }
    if ((event.target as HTMLElement).closest(".react-flow__node")) {
      return;
    }

    const selectedUnitId = canvasStore.selectedUnitId;
    if (!selectedUnitId) {
      toast.error("Select a unit first to add spots");
      canvasStore.setTool("select");
      return;
    }

    const unit = unitStore.getUnit(selectedUnitId);
    if (!unit) {
      return;
    }

    const flowPosition = reactFlowInstance.screenToFlowPosition({
      x: event.clientX,
      y: event.clientY,
    });

    const snappedPosition = canvasStore.snapToGrid
      ? canvasStore.snapPoint(flowPosition)
      : flowPosition;

    const relativePosition = {
      x: snappedPosition.x - unit.position.x,
      y: snappedPosition.y - unit.position.y,
    };

    const currentSpotZoneId = canvasStore.activeSpotZoneId;
    const zones = unit.zones ?? [];

    if (currentSpotZoneId) {
      addSpotToExistingZone({
        unitStore,
        unitId: selectedUnitId,
        zoneId: currentSpotZoneId,
        zones,
        position: relativePosition,
      });
    } else {
      createNewSpotZone({
        unitStore,
        canvasStore,
        unitId: selectedUnitId,
        zoneCount: zones.length,
        position: relativePosition,
      });
    }
  };

  if (!isDrawingTool) {
    return null;
  }

  const unitId = targetUnitId || canvasStore.selectedUnitId;
  const unit = unitId ? unitStore.getUnit(unitId) : null;

  // Get preview color based on next available color index
  const previewColorIndex = unit ? unitStore.getNextColorIndex(unit.id) : 0;
  const previewColor = getZoneColor(previewColorIndex);

  return (
    <>
      {/* Click handler overlay */}
      <div
        className="absolute inset-0 z-10"
        onClick={
          selectedTool === "add-spots" ? handleSpotClick : handleCanvasClick
        }
        onDoubleClick={handleDoubleClick}
        style={{ cursor: "crosshair" }}
      />

      {/* Drawing preview SVG */}
      {isDrawing && currentPoints.length > 0 && unit && (
        <svg
          className="pointer-events-none absolute inset-0 z-20"
          style={{ overflow: "visible" }}
        >
          <DrawingPreview
            colors={previewColor}
            mousePosition={mousePosition}
            points={currentPoints}
            reactFlowInstance={reactFlowInstance}
            tool={selectedTool}
            unitPosition={unit.position}
          />
        </svg>
      )}

      {/* Instructions panel */}
      <Panel className="!top-2" position="top-center">
        <div className="rounded-lg border bg-background/95 px-4 py-2 shadow-lg backdrop-blur">
          <p className="text-muted-foreground text-sm">
            {getInstructions(selectedTool, isDrawing, currentPoints.length)}
          </p>
        </div>
      </Panel>

      {/* Cancel button when drawing */}
      {isDrawing && (
        <Panel className="!bottom-4" position="bottom-center">
          <Button
            onClick={() => {
              canvasStore.cancelDrawing();
              canvasStore.setTool("select");
            }}
            size="sm"
            variant="outline"
          >
            Cancel (Esc)
          </Button>
        </Panel>
      )}
    </>
  );
});

type DrawingPreviewProps = {
  tool: string;
  points: Point[];
  unitPosition: Point;
  mousePosition: Point | null;
  reactFlowInstance: ReturnType<typeof useReactFlow>;
  colors: { fill: string; stroke: string };
};

function DrawingPreview({
  tool,
  points,
  unitPosition,
  mousePosition,
  reactFlowInstance,
  colors,
}: DrawingPreviewProps) {
  // Convert flow coordinates to screen coordinates for SVG
  const toScreen = (point: Point) => {
    const absolute = {
      x: unitPosition.x + point.x,
      y: unitPosition.y + point.y,
    };
    return reactFlowInstance.flowToScreenPosition(absolute);
  };

  const screenPoints = points.map(toScreen);
  const screenMouse = mousePosition
    ? reactFlowInstance.flowToScreenPosition(mousePosition)
    : null;

  if (tool === "draw-area") {
    const pathPoints = [...screenPoints];
    if (screenMouse) {
      pathPoints.push(screenMouse);
    }

    return (
      <g>
        {pathPoints.length >= 3 && (
          <polygon
            fill={colors.fill}
            points={pathPoints.map((p) => `${p.x},${p.y}`).join(" ")}
            stroke={colors.stroke}
            strokeDasharray="5,5"
            strokeWidth={2}
          />
        )}
        {screenMouse && screenPoints.length > 0 && screenPoints.at(-1) && (
          <line
            stroke={colors.stroke}
            strokeDasharray="5,5"
            strokeWidth={2}
            x1={screenPoints.at(-1)?.x}
            x2={screenMouse.x}
            y1={screenPoints.at(-1)?.y}
            y2={screenMouse.y}
          />
        )}
        {screenPoints.map((p) => (
          <circle
            cx={p.x}
            cy={p.y}
            fill={colors.stroke}
            key={`${p.x}-${p.y}`}
            r={4}
          />
        ))}
      </g>
    );
  }

  if (tool === "draw-line") {
    const pathPoints = [...screenPoints];
    if (screenMouse) {
      pathPoints.push(screenMouse);
    }

    return (
      <g>
        {pathPoints.length >= 2 && (
          <polyline
            fill="none"
            points={pathPoints.map((p) => `${p.x},${p.y}`).join(" ")}
            stroke={colors.stroke}
            strokeDasharray="5,5"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={DEFAULT_LINE_WIDTH}
          />
        )}
        {screenPoints.map((p) => (
          <circle
            cx={p.x}
            cy={p.y}
            fill={colors.stroke}
            key={`${p.x}-${p.y}`}
            r={4}
          />
        ))}
      </g>
    );
  }

  return null;
}

function getInstructions(
  tool: string,
  isDrawing: boolean,
  pointCount: number
): string {
  switch (tool) {
    case "draw-area":
      if (!isDrawing) {
        return "Click to start drawing an area zone";
      }
      if (pointCount < 3) {
        return `Click to add points (${pointCount}/3 minimum)`;
      }
      return `${pointCount} points. Double-click to finish, or continue adding points`;
    case "add-spots":
      return "Click to add spot targets. Press Escape when done.";
    case "draw-line":
      if (!isDrawing) {
        return "Click to start drawing a line zone";
      }
      if (pointCount < 2) {
        return `Click to add points (${pointCount}/2 minimum)`;
      }
      return `${pointCount} points. Double-click to finish`;
    default:
      return "";
  }
}
