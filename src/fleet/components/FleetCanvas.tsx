import { useMemo } from "react";
import ReactFlow, {
  Background,
  Controls,
  type Edge,
  type Node,
  type NodeMouseHandler,
} from "reactflow";

import type { FleetProperty, FleetResponse, FleetWateringUnit } from "../types";
import { PropertyNode } from "./PropertyNode";
import { WateringUnitNode } from "./WateringUnitNode";

const nodeTypes = {
  property: PropertyNode,
  wateringUnit: WateringUnitNode,
};

interface FlowResult {
  nodes: Node[];
  edges: Edge[];
}

const LANE_WIDTH = 420;
const NODE_VERTICAL_GAP = 170;

export interface UnitSelectionPayload {
  unit: FleetWateringUnit;
  propertyName: string;
}

interface FleetCanvasProps {
  fleet: FleetResponse;
  selectedUnitId?: string | null;
  onSelectUnit?: (selection: UnitSelectionPayload) => void;
  onBackgroundClick?: () => void;
}

export function FleetCanvas({
  fleet,
  selectedUnitId,
  onSelectUnit,
  onBackgroundClick,
}: FleetCanvasProps) {
  const { nodes, edges } = useMemo(
    () => createFlow(fleet.properties, selectedUnitId),
    [fleet.properties, selectedUnitId],
  );

  const handleNodeClick: NodeMouseHandler = (_, node) => {
    if (node.type !== "wateringUnit" || !node.data) {
      return;
    }

    const data = node.data as { unit?: FleetWateringUnit; propertyName?: string };
    if (data.unit && data.propertyName) {
      onSelectUnit?.({ unit: data.unit, propertyName: data.propertyName });
    }
  };

  return (
    <div className="fleet-canvas">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        fitView
        minZoom={0.5}
        maxZoom={1.5}
        zoomOnScroll
        panOnScroll
        zoomOnPinch
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable={false}
        proOptions={{ hideAttribution: true }}
        className="fleet-reactflow"
        onNodeClick={handleNodeClick}
        onPaneClick={() => onBackgroundClick?.()}
      >
        <Background gap={32} color="rgba(255,255,255,0.05)" />
        <Controls position="top-right" showInteractive={false} />
      </ReactFlow>
    </div>
  );
}

function createFlow(properties: FleetProperty[], selectedUnitId?: string | null): FlowResult {
  const nodes: Node[] = [];

  properties.forEach((property, propertyIndex) => {
    const laneX = propertyIndex * LANE_WIDTH;

    nodes.push({
      id: `property-${property.id}`,
      type: "property",
      draggable: false,
      selectable: false,
      data: {
        name: property.name,
        location: property.location,
        timezone: property.timezone,
      },
      position: { x: laneX, y: -120 },
    });

    property.wateringUnits.forEach((unit, unitIndex) => {
      const isSelected = selectedUnitId === unit.id;

      nodes.push({
        id: `unit-${unit.id}`,
        type: "wateringUnit",
        data: {
          unit,
          propertyName: property.name,
          isSelected,
        },
        position: {
          x: laneX,
          y: unitIndex * NODE_VERTICAL_GAP,
        },
        selected: isSelected,
      });
    });
  });

  return { nodes, edges: [] };
}
