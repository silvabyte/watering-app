import { useCallback, useEffect, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { useReactFlow, Panel } from '@xyflow/react';
import { toast } from 'sonner';
import { useCanvasStore, useUnitStore, useUIStore } from '@/stores/StoreProvider';
import { Button } from '@/components/ui/button';
import { PATTERN_COLORS, type Point, type AreaPattern, type SpotPattern, type LinePattern } from '@/types';

const DEFAULT_SPOT_RADIUS = 5;
const DEFAULT_LINE_WIDTH = 3;

export const DrawingLayer = observer(function DrawingLayer() {
  const canvasStore = useCanvasStore();
  const unitStore = useUnitStore();
  const uiStore = useUIStore();
  const reactFlowInstance = useReactFlow();

  const [mousePosition, setMousePosition] = useState<Point | null>(null);
  const { selectedTool } = canvasStore;
  const { isDrawing, currentPoints, targetUnitId } = canvasStore.drawingState;

  const isDrawingTool = ['draw-area', 'add-spots', 'draw-line'].includes(selectedTool);

  // Track mouse position for preview
  useEffect(() => {
    if (!isDrawingTool) return;

    const handleMouseMove = (e: MouseEvent) => {
      const flowPosition = reactFlowInstance.screenToFlowPosition({
        x: e.clientX,
        y: e.clientY,
      });
      setMousePosition(canvasStore.snapToGrid ? canvasStore.snapPoint(flowPosition) : flowPosition);
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [isDrawingTool, reactFlowInstance, canvasStore]);

  // Start drawing when a drawing tool is selected
  const handleCanvasClick = useCallback(
    (event: React.MouseEvent) => {
      // Only handle clicks on the drawing layer itself
      if ((event.target as HTMLElement).closest('.react-flow__node')) {
        return;
      }

      const selectedUnitId = canvasStore.selectedUnitId;

      // Must have a unit selected to draw patterns
      if (!selectedUnitId) {
        toast.error('Select a unit first to add patterns');
        canvasStore.setTool('select');
        return;
      }

      const flowPosition = reactFlowInstance.screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });

      const snappedPosition = canvasStore.snapToGrid
        ? canvasStore.snapPoint(flowPosition)
        : flowPosition;

      // Get unit position to make points relative
      const unit = unitStore.getUnit(selectedUnitId);
      if (!unit) return;

      const relativePosition = {
        x: snappedPosition.x - unit.position.x,
        y: snappedPosition.y - unit.position.y,
      };

      if (!isDrawing) {
        // Start drawing
        canvasStore.startDrawing(selectedUnitId);
        canvasStore.addDrawingPoint(relativePosition);
      } else {
        // Add point to current drawing
        canvasStore.addDrawingPoint(relativePosition);
      }
    },
    [canvasStore, unitStore, reactFlowInstance, isDrawing]
  );

  // Handle double-click to finish drawing
  const handleDoubleClick = useCallback(() => {
    if (!isDrawing || !targetUnitId) return;

    const points = canvasStore.finishDrawing();

    if (points.length < 2) {
      toast.error('Need at least 2 points');
      return;
    }

    const patternCount = unitStore.getUnit(targetUnitId)?.patterns.length ?? 0;

    if (selectedTool === 'draw-area') {
      if (points.length < 3) {
        toast.error('Need at least 3 points for an area');
        return;
      }
      const pattern: AreaPattern = {
        id: crypto.randomUUID(),
        name: `Area ${patternCount + 1}`,
        type: 'area',
        enabled: true,
        points,
      };
      unitStore.addPattern(targetUnitId, pattern);
      toast.success('Area pattern created');
    } else if (selectedTool === 'draw-line') {
      const pattern: LinePattern = {
        id: crypto.randomUUID(),
        name: `Line ${patternCount + 1}`,
        type: 'line',
        enabled: true,
        path: points,
        width: DEFAULT_LINE_WIDTH,
      };
      unitStore.addPattern(targetUnitId, pattern);
      toast.success('Line pattern created');
    }

    canvasStore.setTool('select');
    uiStore.openPanel('unit-config');
  }, [isDrawing, targetUnitId, selectedTool, canvasStore, unitStore, uiStore]);

  // For spots, each click creates a spot immediately
  const handleSpotClick = useCallback(
    (event: React.MouseEvent) => {
      if (selectedTool !== 'add-spots') return;
      if ((event.target as HTMLElement).closest('.react-flow__node')) return;

      const selectedUnitId = canvasStore.selectedUnitId;
      if (!selectedUnitId) {
        toast.error('Select a unit first to add spots');
        canvasStore.setTool('select');
        return;
      }

      const unit = unitStore.getUnit(selectedUnitId);
      if (!unit) return;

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

      // Check if we already have a spot pattern we're adding to
      let spotPattern = unit.patterns.find(
        (p): p is SpotPattern => p.type === 'spot' && canvasStore.drawingState.isDrawing
      );

      if (!spotPattern || !canvasStore.drawingState.isDrawing) {
        // Create new spot pattern
        const patternCount = unit.patterns.length;
        spotPattern = {
          id: crypto.randomUUID(),
          name: `Spots ${patternCount + 1}`,
          type: 'spot',
          enabled: true,
          targets: [{ ...relativePosition, radius: DEFAULT_SPOT_RADIUS }],
        };
        unitStore.addPattern(selectedUnitId, spotPattern);
        canvasStore.startDrawing(selectedUnitId);
        toast.success('Spot added. Click to add more, press Escape when done.');
      } else {
        // Add to existing spot pattern
        const existingPattern = unit.patterns.find(p => p.type === 'spot') as SpotPattern;
        if (existingPattern) {
          existingPattern.targets.push({ ...relativePosition, radius: DEFAULT_SPOT_RADIUS });
          unitStore.updatePattern(selectedUnitId, existingPattern.id, {
            targets: existingPattern.targets,
          } as Partial<SpotPattern>);
        }
      }
    },
    [selectedTool, canvasStore, unitStore, reactFlowInstance]
  );

  // Cancel drawing on escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isDrawing) {
        canvasStore.cancelDrawing();
        canvasStore.setTool('select');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isDrawing, canvasStore]);

  if (!isDrawingTool) return null;

  const unit = targetUnitId ? unitStore.getUnit(targetUnitId) : 
    canvasStore.selectedUnitId ? unitStore.getUnit(canvasStore.selectedUnitId) : null;

  return (
    <>
      {/* Click handler overlay */}
      <div
        className="absolute inset-0 z-10"
        style={{ cursor: 'crosshair' }}
        onClick={selectedTool === 'add-spots' ? handleSpotClick : handleCanvasClick}
        onDoubleClick={handleDoubleClick}
      />

      {/* Drawing preview SVG */}
      {isDrawing && currentPoints.length > 0 && unit && (
        <svg
          className="absolute inset-0 pointer-events-none z-20"
          style={{ overflow: 'visible' }}
        >
          <DrawingPreview
            tool={selectedTool}
            points={currentPoints}
            unitPosition={unit.position}
            mousePosition={mousePosition}
            reactFlowInstance={reactFlowInstance}
          />
        </svg>
      )}

      {/* Instructions panel */}
      <Panel position="top-center" className="!top-2">
        <div className="bg-background/95 backdrop-blur border rounded-lg px-4 py-2 shadow-lg">
          <p className="text-sm text-muted-foreground">
            {getInstructions(selectedTool, isDrawing, currentPoints.length)}
          </p>
        </div>
      </Panel>

      {/* Cancel button when drawing */}
      {isDrawing && (
        <Panel position="bottom-center" className="!bottom-4">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              canvasStore.cancelDrawing();
              canvasStore.setTool('select');
            }}
          >
            Cancel (Esc)
          </Button>
        </Panel>
      )}
    </>
  );
});

interface DrawingPreviewProps {
  tool: string;
  points: Point[];
  unitPosition: Point;
  mousePosition: Point | null;
  reactFlowInstance: ReturnType<typeof useReactFlow>;
}

function DrawingPreview({
  tool,
  points,
  unitPosition,
  mousePosition,
  reactFlowInstance,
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

  const colors = tool === 'draw-area'
    ? PATTERN_COLORS.area
    : tool === 'draw-line'
    ? PATTERN_COLORS.line
    : PATTERN_COLORS.spot;

  if (tool === 'draw-area') {
    // Draw polygon with preview line to mouse
    const pathPoints = [...screenPoints];
    if (screenMouse) {
      pathPoints.push(screenMouse);
    }

    return (
      <g>
        {/* Filled polygon preview */}
        {pathPoints.length >= 3 && (
          <polygon
            points={pathPoints.map(p => `${p.x},${p.y}`).join(' ')}
            fill={colors.fill}
            stroke={colors.stroke}
            strokeWidth={2}
            strokeDasharray="5,5"
          />
        )}
        {/* Line from last point to mouse */}
        {screenMouse && screenPoints.length > 0 && screenPoints[screenPoints.length - 1] && (
          <line
            x1={screenPoints[screenPoints.length - 1]!.x}
            y1={screenPoints[screenPoints.length - 1]!.y}
            x2={screenMouse.x}
            y2={screenMouse.y}
            stroke={colors.stroke}
            strokeWidth={2}
            strokeDasharray="5,5"
          />
        )}
        {/* Points */}
        {screenPoints.map((p, i) => (
          <circle
            key={i}
            cx={p.x}
            cy={p.y}
            r={4}
            fill={colors.stroke}
          />
        ))}
      </g>
    );
  }

  if (tool === 'draw-line') {
    // Draw polyline with preview line to mouse
    const pathPoints = [...screenPoints];
    if (screenMouse) {
      pathPoints.push(screenMouse);
    }

    return (
      <g>
        {pathPoints.length >= 2 && (
          <polyline
            points={pathPoints.map(p => `${p.x},${p.y}`).join(' ')}
            fill="none"
            stroke={colors.stroke}
            strokeWidth={DEFAULT_LINE_WIDTH}
            strokeDasharray="5,5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
        {/* Points */}
        {screenPoints.map((p, i) => (
          <circle
            key={i}
            cx={p.x}
            cy={p.y}
            r={4}
            fill={colors.stroke}
          />
        ))}
      </g>
    );
  }

  return null;
}

function getInstructions(tool: string, isDrawing: boolean, pointCount: number): string {
  switch (tool) {
    case 'draw-area':
      if (!isDrawing) return 'Click to start drawing an area polygon';
      if (pointCount < 3) return `Click to add points (${pointCount}/3 minimum)`;
      return `${pointCount} points. Double-click to finish, or continue adding points`;
    case 'add-spots':
      return 'Click to add spot targets. Press Escape when done.';
    case 'draw-line':
      if (!isDrawing) return 'Click to start drawing a line path';
      if (pointCount < 2) return `Click to add points (${pointCount}/2 minimum)`;
      return `${pointCount} points. Double-click to finish`;
    default:
      return '';
  }
}
