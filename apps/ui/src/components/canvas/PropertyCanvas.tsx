import { useCallback, useEffect, useRef } from 'react';
import { observer } from 'mobx-react-lite';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  useReactFlow,
  ReactFlowProvider,
  BackgroundVariant,
  type Node,
  type NodeChange,
  applyNodeChanges,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';

import { usePropertyStore, useUnitStore, useCanvasStore, useHistoryStore, useUIStore } from '@/stores/StoreProvider';
import { UnitNode } from './nodes/UnitNode';
import { ToolPalette } from './tools/ToolPalette';
import { DrawingLayer } from './tools/DrawingLayer';
import { MeasureLayer } from './tools/MeasureLayer';
import { CanvasContextMenu } from './CanvasContextMenu';
import type { Unit } from '@/types';

// Custom node types
const nodeTypes = {
  unit: UnitNode,
};

// Convert Unit to React Flow Node
function unitToNode(unit: Unit): Node {
  return {
    id: unit.id,
    type: 'unit',
    position: unit.position,
    data: {
      unit,
    },
  };
}

const PropertyCanvasInner = observer(function PropertyCanvasInner() {
  const propertyStore = usePropertyStore();
  const unitStore = useUnitStore();
  const canvasStore = useCanvasStore();
  const historyStore = useHistoryStore();
  const uiStore = useUIStore();
  const reactFlowInstance = useReactFlow();
  const containerRef = useRef<HTMLDivElement>(null);

  const property = propertyStore.currentProperty;
  const units = unitStore.unitsForCurrentProperty;

  // Convert MobX units to React Flow nodes
  const [nodes, setNodes] = useNodesState(units.map(unitToNode));
  const [edges, , onEdgesChange] = useEdgesState([]);

  // Create a serialized version of units to detect deep changes
  // This ensures re-render when unit properties (like name) change
  const unitsSnapshot = JSON.stringify(units.map(u => ({ 
    id: u.id, 
    name: u.name, 
    position: u.position, 
    zones: u.zones?.length ?? 0,
    status: u.status,
    coverageRadius: u.coverageRadius,
  })));

  // Sync nodes when units change (including property changes)
  useEffect(() => {
    setNodes(units.map(unitToNode));
  }, [unitsSnapshot, setNodes, units]);

  // Handle node changes (position, selection, etc.)
  const onNodesChange = useCallback(
    (changes: NodeChange<Node>[]) => {
      // Apply changes to React Flow's internal state
      setNodes((nds) => applyNodeChanges(changes, nds));

      // Sync position changes back to MobX store
      for (const change of changes) {
        if (change.type === 'position' && change.position) {
          unitStore.updateUnitPosition(change.id, change.position);
        }
        if (change.type === 'select') {
          if (change.selected) {
            canvasStore.selectUnit(change.id);
            uiStore.openPanel('unit-config');
          } else if (canvasStore.selectedUnitId === change.id) {
            canvasStore.selectUnit(null);
          }
        }
      }
    },
    [setNodes, unitStore, canvasStore, uiStore]
  );

  // Handle node drag end - snapshot for undo
  const onNodeDragStop = useCallback(() => {
    historyStore.snapshot();
  }, [historyStore]);

  // Handle canvas click - add unit if in add-unit mode
  const onPaneClick = useCallback(
    (event: React.MouseEvent) => {
      if (canvasStore.selectedTool === 'add-unit') {
        // Convert screen coordinates to flow coordinates
        const flowPosition = reactFlowInstance.screenToFlowPosition({
          x: event.clientX,
          y: event.clientY,
        });

        // Snap to grid if enabled
        const snappedPosition = canvasStore.snapToGrid
          ? canvasStore.snapPoint(flowPosition)
          : flowPosition;

        const unit = unitStore.createUnit(snappedPosition);
        
        // Select the new unit and open config panel
        canvasStore.selectUnit(unit.id);
        uiStore.openPanel('unit-config');
        
        // Switch back to select tool
        canvasStore.setTool('select');
      } else {
        // Deselect when clicking empty canvas
        canvasStore.selectUnit(null);
        uiStore.closePanel('unit-config');
      }
    },
    [canvasStore, unitStore, uiStore, reactFlowInstance]
  );

  // Handle viewport changes
  const onMoveEnd = useCallback(
    (_event: unknown, viewport: { x: number; y: number; zoom: number }) => {
      if (property) {
        propertyStore.updateCanvasState(property.id, { viewport });
      }
    },
    [property, propertyStore]
  );

  if (!property) {
    return null;
  }

  const { viewport, gridEnabled, snapToGrid: snap, gridSize } = property.canvasState;

  // Cursor based on current tool
  const getCursor = () => {
    switch (canvasStore.selectedTool) {
      case 'add-unit':
        return 'crosshair';
      case 'draw-area':
      case 'draw-line':
      case 'add-spots':
        return 'crosshair';
      case 'measure':
        return 'crosshair';
      default:
        return 'grab';
    }
  };

  return (
    <CanvasContextMenu>
      <div ref={containerRef} className="w-full h-full relative">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onNodeDragStop={onNodeDragStop}
          onPaneClick={onPaneClick}
          onMoveEnd={onMoveEnd}
          nodeTypes={nodeTypes}
          defaultViewport={viewport}
          snapToGrid={snap}
          snapGrid={[gridSize, gridSize]}
          fitView
          fitViewOptions={{ padding: 0.2 }}
          className="bg-background"
          style={{ cursor: getCursor() }}
          deleteKeyCode={['Backspace', 'Delete']}
          selectionKeyCode={['Shift']}
          multiSelectionKeyCode={['Meta', 'Control']}
        >
          {gridEnabled && (
            <Background
              variant={BackgroundVariant.Dots}
              gap={gridSize}
              size={1}
              color="hsl(var(--muted-foreground) / 0.3)"
            />
          )}
          <Controls className="!bg-background !border !shadow-sm" />
          <MiniMap
            nodeColor={() => 'hsl(var(--primary))'}
            maskColor="hsl(var(--background) / 0.8)"
            className="!bg-background !border !shadow-sm"
          />
        </ReactFlow>

        {/* Floating tool palette */}
        <ToolPalette />

        {/* Drawing layer for pattern creation */}
        <DrawingLayer />

        {/* Measure tool layer */}
        <MeasureLayer />
      </div>
    </CanvasContextMenu>
  );
});

// Wrap with ReactFlowProvider to use hooks
export const PropertyCanvas = observer(function PropertyCanvas() {
  return (
    <ReactFlowProvider>
      <PropertyCanvasInner />
    </ReactFlowProvider>
  );
});
