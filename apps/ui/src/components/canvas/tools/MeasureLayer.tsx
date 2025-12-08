import { Panel, useReactFlow } from "@xyflow/react";
import { observer } from "mobx-react-lite";
import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { getRootStore } from "@/stores";
import type { Point } from "@/types";

type MeasureState = {
  startPoint: Point | null;
  endPoint: Point | null;
  mousePosition: Point | null;
};

export const MeasureLayer = observer(function MeasureLayer() {
  const { canvasStore, userStore } = getRootStore();
  const reactFlowInstance = useReactFlow();

  const [measureState, setMeasureState] = useState<MeasureState>({
    startPoint: null,
    endPoint: null,
    mousePosition: null,
  });

  const isMeasuring = canvasStore.selectedTool === "measure";
  const measurementUnit = userStore.measurementUnit;
  const unitLabel = measurementUnit === "feet" ? "ft" : "m";

  // Track mouse position
  useEffect(() => {
    if (!isMeasuring) {
      return;
    }

    const handleMouseMove = (e: MouseEvent) => {
      const flowPosition = reactFlowInstance.screenToFlowPosition({
        x: e.clientX,
        y: e.clientY,
      });
      setMeasureState((prev) => ({
        ...prev,
        mousePosition: canvasStore.snapToGrid
          ? canvasStore.snapPoint(flowPosition)
          : flowPosition,
      }));
    };

    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, [isMeasuring, reactFlowInstance, canvasStore]);

  // Handle clicks for measurement
  const handleClick = useCallback(
    (event: React.MouseEvent) => {
      if ((event.target as HTMLElement).closest(".react-flow__node")) {
        return;
      }

      const flowPosition = reactFlowInstance.screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });

      const snappedPosition = canvasStore.snapToGrid
        ? canvasStore.snapPoint(flowPosition)
        : flowPosition;

      if (!measureState.startPoint) {
        // Set start point
        setMeasureState({
          startPoint: snappedPosition,
          endPoint: null,
          mousePosition: snappedPosition,
        });
      } else if (measureState.endPoint) {
        // Start new measurement
        setMeasureState({
          startPoint: snappedPosition,
          endPoint: null,
          mousePosition: snappedPosition,
        });
      } else {
        // Set end point and complete measurement
        setMeasureState((prev) => ({
          ...prev,
          endPoint: snappedPosition,
        }));
      }
    },
    [
      canvasStore,
      reactFlowInstance,
      measureState.startPoint,
      measureState.endPoint,
    ]
  );

  // Cancel on escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isMeasuring) {
        setMeasureState({
          startPoint: null,
          endPoint: null,
          mousePosition: null,
        });
        canvasStore.setTool("select");
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isMeasuring, canvasStore]);

  // Calculate distance between two points
  const calculateDistance = (p1: Point, p2: Point): number => {
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    return Math.sqrt(dx * dx + dy * dy);
  };

  // Reset when tool changes
  useEffect(() => {
    if (!isMeasuring) {
      setMeasureState({
        startPoint: null,
        endPoint: null,
        mousePosition: null,
      });
    }
  }, [isMeasuring]);

  if (!isMeasuring) {
    return null;
  }

  const { startPoint, endPoint, mousePosition } = measureState;
  const currentEndPoint = endPoint || mousePosition;

  // Calculate distance for display
  const distance =
    startPoint && currentEndPoint
      ? calculateDistance(startPoint, currentEndPoint)
      : 0;

  // Convert to screen coordinates for SVG rendering
  const toScreen = (point: Point) =>
    reactFlowInstance.flowToScreenPosition(point);

  const screenStart = startPoint ? toScreen(startPoint) : null;
  const screenEnd = currentEndPoint ? toScreen(currentEndPoint) : null;

  return (
    <>
      {/* Click handler overlay */}
      <div
        className="absolute inset-0 z-10"
        onClick={handleClick}
        style={{ cursor: "crosshair" }}
      />

      {/* Measurement line SVG */}
      {screenStart && screenEnd && (
        <svg
          className="pointer-events-none absolute inset-0 z-20"
          style={{ overflow: "visible" }}
        >
          {/* Main measurement line */}
          <line
            stroke="hsl(var(--primary))"
            strokeDasharray={endPoint ? undefined : "5,5"}
            strokeWidth={2}
            x1={screenStart.x}
            x2={screenEnd.x}
            y1={screenStart.y}
            y2={screenEnd.y}
          />

          {/* Start point */}
          <circle
            cx={screenStart.x}
            cy={screenStart.y}
            fill="hsl(var(--primary))"
            r={6}
            stroke="hsl(var(--background))"
            strokeWidth={2}
          />

          {/* End point */}
          <circle
            cx={screenEnd.x}
            cy={screenEnd.y}
            fill={
              endPoint ? "hsl(var(--primary))" : "hsl(var(--primary) / 0.5)"
            }
            r={6}
            stroke="hsl(var(--background))"
            strokeWidth={2}
          />

          {/* Distance label */}
          {distance > 0 && (
            <g>
              {/* Background for readability */}
              <rect
                fill="hsl(var(--background))"
                height={24}
                rx={4}
                stroke="hsl(var(--border))"
                width={60}
                x={(screenStart.x + screenEnd.x) / 2 - 30}
                y={(screenStart.y + screenEnd.y) / 2 - 12}
              />
              <text
                className="fill-foreground font-medium text-xs"
                textAnchor="middle"
                x={(screenStart.x + screenEnd.x) / 2}
                y={(screenStart.y + screenEnd.y) / 2 + 4}
              >
                {distance.toFixed(1)} {unitLabel}
              </text>
            </g>
          )}
        </svg>
      )}

      {/* Instructions panel */}
      <Panel className="!top-2" position="top-center">
        <div className="rounded-lg border bg-background/95 px-4 py-2 shadow-lg backdrop-blur">
          <p className="text-muted-foreground text-sm">
            {getInstructions(startPoint, endPoint)}
          </p>
        </div>
      </Panel>

      {/* Distance display when completed */}
      {endPoint && (
        <Panel className="!bottom-4" position="bottom-center">
          <div className="flex items-center gap-2">
            <div className="rounded-lg border bg-background/95 px-4 py-2 shadow-lg backdrop-blur">
              <p className="font-medium text-sm">
                Distance: {distance.toFixed(1)} {unitLabel}
              </p>
            </div>
            <Button
              onClick={() => {
                setMeasureState({
                  startPoint: null,
                  endPoint: null,
                  mousePosition: null,
                });
              }}
              size="sm"
              variant="outline"
            >
              New Measurement
            </Button>
            <Button
              onClick={() => {
                setMeasureState({
                  startPoint: null,
                  endPoint: null,
                  mousePosition: null,
                });
                canvasStore.setTool("select");
              }}
              size="sm"
              variant="outline"
            >
              Done
            </Button>
          </div>
        </Panel>
      )}
    </>
  );
});

function getInstructions(
  startPoint: Point | null,
  endPoint: Point | null
): string {
  if (!startPoint) {
    return "Click to set the start point of measurement";
  }
  if (!endPoint) {
    return "Click to set the end point";
  }
  return "Measurement complete. Click to start a new measurement.";
}
