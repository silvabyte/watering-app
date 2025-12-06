import { useCallback, useEffect, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { useReactFlow, Panel } from '@xyflow/react';
import { useCanvasStore, useUserStore } from '@/stores/StoreProvider';
import { Button } from '@/components/ui/button';
import type { Point } from '@/types';

interface MeasureState {
  startPoint: Point | null;
  endPoint: Point | null;
  mousePosition: Point | null;
}

export const MeasureLayer = observer(function MeasureLayer() {
  const canvasStore = useCanvasStore();
  const userStore = useUserStore();
  const reactFlowInstance = useReactFlow();

  const [measureState, setMeasureState] = useState<MeasureState>({
    startPoint: null,
    endPoint: null,
    mousePosition: null,
  });

  const isMeasuring = canvasStore.selectedTool === 'measure';
  const measurementUnit = userStore.measurementUnit;
  const unitLabel = measurementUnit === 'feet' ? 'ft' : 'm';

  // Track mouse position
  useEffect(() => {
    if (!isMeasuring) return;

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

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [isMeasuring, reactFlowInstance, canvasStore]);

  // Handle clicks for measurement
  const handleClick = useCallback(
    (event: React.MouseEvent) => {
      if ((event.target as HTMLElement).closest('.react-flow__node')) {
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
      } else if (!measureState.endPoint) {
        // Set end point and complete measurement
        setMeasureState((prev) => ({
          ...prev,
          endPoint: snappedPosition,
        }));
      } else {
        // Start new measurement
        setMeasureState({
          startPoint: snappedPosition,
          endPoint: null,
          mousePosition: snappedPosition,
        });
      }
    },
    [canvasStore, reactFlowInstance, measureState.startPoint, measureState.endPoint]
  );

  // Cancel on escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isMeasuring) {
        setMeasureState({
          startPoint: null,
          endPoint: null,
          mousePosition: null,
        });
        canvasStore.setTool('select');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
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

  if (!isMeasuring) return null;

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
        style={{ cursor: 'crosshair' }}
        onClick={handleClick}
      />

      {/* Measurement line SVG */}
      {screenStart && screenEnd && (
        <svg
          className="absolute inset-0 pointer-events-none z-20"
          style={{ overflow: 'visible' }}
        >
          {/* Main measurement line */}
          <line
            x1={screenStart.x}
            y1={screenStart.y}
            x2={screenEnd.x}
            y2={screenEnd.y}
            stroke="hsl(var(--primary))"
            strokeWidth={2}
            strokeDasharray={endPoint ? undefined : '5,5'}
          />

          {/* Start point */}
          <circle
            cx={screenStart.x}
            cy={screenStart.y}
            r={6}
            fill="hsl(var(--primary))"
            stroke="hsl(var(--background))"
            strokeWidth={2}
          />

          {/* End point */}
          <circle
            cx={screenEnd.x}
            cy={screenEnd.y}
            r={6}
            fill={endPoint ? 'hsl(var(--primary))' : 'hsl(var(--primary) / 0.5)'}
            stroke="hsl(var(--background))"
            strokeWidth={2}
          />

          {/* Distance label */}
          {distance > 0 && (
            <g>
              {/* Background for readability */}
              <rect
                x={(screenStart.x + screenEnd.x) / 2 - 30}
                y={(screenStart.y + screenEnd.y) / 2 - 12}
                width={60}
                height={24}
                rx={4}
                fill="hsl(var(--background))"
                stroke="hsl(var(--border))"
              />
              <text
                x={(screenStart.x + screenEnd.x) / 2}
                y={(screenStart.y + screenEnd.y) / 2 + 4}
                textAnchor="middle"
                className="text-xs font-medium fill-foreground"
              >
                {distance.toFixed(1)} {unitLabel}
              </text>
            </g>
          )}
        </svg>
      )}

      {/* Instructions panel */}
      <Panel position="top-center" className="!top-2">
        <div className="bg-background/95 backdrop-blur border rounded-lg px-4 py-2 shadow-lg">
          <p className="text-sm text-muted-foreground">
            {getInstructions(startPoint, endPoint)}
          </p>
        </div>
      </Panel>

      {/* Distance display when completed */}
      {endPoint && (
        <Panel position="bottom-center" className="!bottom-4">
          <div className="flex items-center gap-2">
            <div className="bg-background/95 backdrop-blur border rounded-lg px-4 py-2 shadow-lg">
              <p className="text-sm font-medium">
                Distance: {distance.toFixed(1)} {unitLabel}
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setMeasureState({
                  startPoint: null,
                  endPoint: null,
                  mousePosition: null,
                });
              }}
            >
              New Measurement
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setMeasureState({
                  startPoint: null,
                  endPoint: null,
                  mousePosition: null,
                });
                canvasStore.setTool('select');
              }}
            >
              Done
            </Button>
          </div>
        </Panel>
      )}
    </>
  );
});

function getInstructions(startPoint: Point | null, endPoint: Point | null): string {
  if (!startPoint) {
    return 'Click to set the start point of measurement';
  }
  if (!endPoint) {
    return 'Click to set the end point';
  }
  return 'Measurement complete. Click to start a new measurement.';
}
