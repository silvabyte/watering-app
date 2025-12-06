import { useCallback, useEffect } from 'react';
import { observer } from 'mobx-react-lite';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  BackgroundVariant,
  type Node,
  type NodeChange,
  applyNodeChanges,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';

import { usePropertyStore, useUnitStore, useCanvasStore, useHistoryStore } from '@/stores/StoreProvider';
import { UnitNode } from './nodes/UnitNode';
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

export const PropertyCanvas = observer(function PropertyCanvas() {
  const propertyStore = usePropertyStore();
  const unitStore = useUnitStore();
  const canvasStore = useCanvasStore();
  const historyStore = useHistoryStore();

  const property = propertyStore.currentProperty;
  const units = unitStore.unitsForCurrentProperty;

  // Convert MobX units to React Flow nodes
  const [nodes, setNodes] = useNodesState(units.map(unitToNode));
  const [edges, , onEdgesChange] = useEdgesState([]);

  // Sync nodes when units change
  useEffect(() => {
    setNodes(units.map(unitToNode));
  }, [units, setNodes]);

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
          } else if (canvasStore.selectedUnitId === change.id) {
            canvasStore.selectUnit(null);
          }
        }
      }
    },
    [setNodes, unitStore, canvasStore]
  );

  // Handle node drag end - snapshot for undo
  const onNodeDragStop = useCallback(() => {
    historyStore.snapshot();
  }, [historyStore]);

  // Handle canvas click - add unit if in add-unit mode
  const onPaneClick = useCallback(
    (event: React.MouseEvent) => {
      if (canvasStore.selectedTool === 'add-unit') {
        // Get the canvas position from the click
        const target = event.target as HTMLElement;
        const rect = target.getBoundingClientRect();
        const position = {
          x: event.clientX - rect.left,
          y: event.clientY - rect.top,
        };

        // Snap to grid if enabled
        const snappedPosition = canvasStore.snapToGrid
          ? canvasStore.snapPoint(position)
          : position;

        unitStore.createUnit(snappedPosition);
        
        // Switch back to select tool
        canvasStore.setTool('select');
      } else {
        // Deselect when clicking empty canvas
        canvasStore.selectUnit(null);
      }
    },
    [canvasStore, unitStore]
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

  return (
    <div className="w-full h-full">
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
      >
        {gridEnabled && (
          <Background
            variant={BackgroundVariant.Dots}
            gap={gridSize}
            size={1}
            color="hsl(var(--muted-foreground) / 0.3)"
          />
        )}
        <Controls />
        <MiniMap
          nodeColor={() => 'hsl(var(--primary))'}
          maskColor="hsl(var(--background) / 0.8)"
          className="!bg-background border"
        />
      </ReactFlow>
    </div>
  );
});
