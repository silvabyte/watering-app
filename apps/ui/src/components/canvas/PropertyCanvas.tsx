import {
  applyNodeChanges,
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  type Node,
  type NodeChange,
  ReactFlow,
  ReactFlowProvider,
  useEdgesState,
  useNodesState,
  useReactFlow,
} from "@xyflow/react";
import { observer } from "mobx-react-lite";
import { useCallback, useEffect, useRef } from "react";
import "@xyflow/react/dist/style.css";

import { getRootStore, type PanelType } from "@/stores";
import type { Unit } from "@/types";
import { CanvasContextMenu } from "./CanvasContextMenu";
import { UnitNode } from "./nodes/UnitNode";
import { DrawingLayer } from "./tools/DrawingLayer";
import { MeasureLayer } from "./tools/MeasureLayer";
import { ToolPalette } from "./tools/ToolPalette";

// Custom node types
const nodeTypes = {
  unit: UnitNode,
};

// Helper to handle a single position change
function handlePositionChange(
  change: NodeChange<Node>,
  unitStore: {
    updateUnitPosition: (
      id: string,
      position: { x: number; y: number }
    ) => void;
  }
): void {
  if (change.type !== "position" || !change.position) {
    return;
  }
  unitStore.updateUnitPosition(change.id, change.position);
}

// Helper to handle a single selection change
function handleSelectionChange(
  change: NodeChange<Node>,
  canvasStore: {
    selectUnit: (id: string | null) => void;
    selectedUnitId: string | null;
  },
  uiStore: { openPanel: (panel: PanelType) => void }
): void {
  if (change.type !== "select") {
    return;
  }
  if (change.selected) {
    canvasStore.selectUnit(change.id);
    uiStore.openPanel("unit-config");
    return;
  }
  if (canvasStore.selectedUnitId === change.id) {
    canvasStore.selectUnit(null);
  }
}

// Convert Unit to React Flow Node
function unitToNode(unit: Unit): Node {
  return {
    id: unit.id,
    type: "unit",
    position: unit.position,
    data: {
      unit,
    },
  };
}

const PropertyCanvasInner = observer(function PropertyCanvasInner() {
  const { propertyStore, unitStore, canvasStore, historyStore, uiStore } =
    getRootStore();
  const reactFlowInstance = useReactFlow();
  const containerRef = useRef<HTMLDivElement>(null);

  const property = propertyStore.currentProperty;
  const units = unitStore.unitsForCurrentProperty;

  // Convert MobX units to React Flow nodes
  const [nodes, setNodes] = useNodesState(units.map(unitToNode));
  const [edges, , onEdgesChange] = useEdgesState([]);

  // Create a serialized version of units to detect deep changes
  // This ensures re-render when unit properties (like name) change
  const _unitsSnapshot = JSON.stringify(
    units.map((u) => ({
      id: u.id,
      name: u.name,
      position: u.position,
      zones: u.zones?.length ?? 0,
      status: u.status,
      coverageRadius: u.coverageRadius,
    }))
  );

  // Sync nodes when units change (including property changes)
  useEffect(() => {
    setNodes(units.map(unitToNode));
  }, [setNodes, units]);

  // Handle node changes (position, selection, etc.)
  const onNodesChange = useCallback(
    (changes: NodeChange<Node>[]) => {
      // Apply changes to React Flow's internal state
      setNodes((nds) => applyNodeChanges(changes, nds));

      // Sync changes back to MobX store
      for (const change of changes) {
        handlePositionChange(change, unitStore);
        handleSelectionChange(change, canvasStore, uiStore);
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
      if (canvasStore.selectedTool === "add-unit") {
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
        uiStore.openPanel("unit-config");

        // Switch back to select tool
        canvasStore.setTool("select");
      } else {
        // Deselect when clicking empty canvas
        canvasStore.selectUnit(null);
        uiStore.closePanel("unit-config");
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

  const {
    viewport,
    gridEnabled,
    snapToGrid: snap,
    gridSize,
  } = property.canvasState;

  // Cursor based on current tool
  const getCursor = () => {
    switch (canvasStore.selectedTool) {
      case "add-unit":
        return "crosshair";
      case "draw-area":
      case "draw-line":
      case "add-spots":
        return "crosshair";
      case "measure":
        return "crosshair";
      default:
        return "grab";
    }
  };

  return (
    <CanvasContextMenu>
      <div className="relative h-full w-full" ref={containerRef}>
        <ReactFlow
          className="bg-background"
          defaultViewport={viewport}
          deleteKeyCode={["Backspace", "Delete"]}
          edges={edges}
          fitView
          fitViewOptions={{ padding: 0.2 }}
          multiSelectionKeyCode={["Meta", "Control"]}
          nodes={nodes}
          nodeTypes={nodeTypes}
          onEdgesChange={onEdgesChange}
          onMoveEnd={onMoveEnd}
          onNodeDragStop={onNodeDragStop}
          onNodesChange={onNodesChange}
          onPaneClick={onPaneClick}
          selectionKeyCode={["Shift"]}
          snapGrid={[gridSize, gridSize]}
          snapToGrid={snap}
          style={{ cursor: getCursor() }}
        >
          {gridEnabled && (
            <Background
              color="hsl(var(--muted-foreground) / 0.3)"
              gap={gridSize}
              size={1}
              variant={BackgroundVariant.Dots}
            />
          )}
          <Controls className="!bg-background !border !shadow-sm" />
          <MiniMap
            className="!bg-background !border !shadow-sm"
            maskColor="hsl(var(--background) / 0.8)"
            nodeColor={() => "hsl(var(--primary))"}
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
