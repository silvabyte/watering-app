import { useMemo } from "react";
import ReactFlow, { Background, Controls, type Edge, type Node } from "reactflow";

import type { FleetProperty, FleetResponse } from "../types";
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

export function FleetCanvas({ fleet }: { fleet: FleetResponse }) {
  const { nodes, edges } = useMemo(() => createFlow(fleet.properties), [fleet.properties]);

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
        proOptions={{ hideAttribution: true }}
        className="fleet-reactflow"
      >
        <Background gap={32} color="rgba(255,255,255,0.05)" />
        <Controls position="top-right" showInteractive={false} />
      </ReactFlow>
    </div>
  );
}

function createFlow(properties: FleetProperty[]): FlowResult {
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
      nodes.push({
        id: `unit-${unit.id}`,
        type: "wateringUnit",
        data: {
          unit,
          propertyName: property.name,
        },
        position: {
          x: laneX,
          y: unitIndex * NODE_VERTICAL_GAP,
        },
      });
    });
  });

  return { nodes, edges: [] };
}
