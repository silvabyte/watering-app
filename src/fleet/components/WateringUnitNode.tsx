import type { NodeProps } from "reactflow";
import clsx from "clsx";

import type { FleetWateringUnit } from "../types";
import { formatRelative } from "../utils/time";

interface WateringUnitNodeData {
  unit: FleetWateringUnit;
  propertyName: string;
}

const statusCopy: Record<
  FleetWateringUnit["status"],
  { label: string; colorClass: string; chipClass: string }
> = {
  idle: {
    label: "Idle",
    colorClass: "status-idle",
    chipClass: "chip-idle",
  },
  watering: {
    label: "Watering",
    colorClass: "status-watering",
    chipClass: "chip-watering",
  },
  alert: {
    label: "Alert",
    colorClass: "status-alert",
    chipClass: "chip-alert",
  },
  unreachable: {
    label: "Unreachable",
    colorClass: "status-unreachable",
    chipClass: "chip-unreachable",
  },
};

export function WateringUnitNode({ data }: NodeProps<WateringUnitNodeData>) {
  const { unit, propertyName } = data;
  const status = statusCopy[unit.status];

  return (
    <div className={clsx("unit-node", status.colorClass)}>
      <div className="unit-node__header">
        <div>
          <p className="unit-node__name">{unit.label}</p>
          <p className="unit-node__property">{propertyName}</p>
        </div>
        <span className={clsx("unit-node__badge", status.chipClass)}>{status.label}</span>
      </div>

      <div className="unit-node__body">
        <div className="unit-node__meta">
          <p className="unit-node__meta-label">Zones</p>
          <div className="unit-node__zones">
            {unit.zones.map((zone) => (
              <span key={zone.id} className="zone-chip">
                {zone.sequence}. {zone.name}
              </span>
            ))}
            {unit.zones.length === 0 && <span className="zone-chip muted">No zones linked</span>}
          </div>
        </div>
        <div className="unit-node__meta">
          <p className="unit-node__meta-label">Last heartbeat</p>
          <p className="unit-node__meta-value">{formatRelative(unit.lastHeartbeatAt)}</p>
        </div>
      </div>
    </div>
  );
}
