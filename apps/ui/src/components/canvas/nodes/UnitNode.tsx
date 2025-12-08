import {
  type Node,
  type NodeProps,
  NodeToolbar,
  Position,
} from "@xyflow/react";
import { Copy, Droplets, Settings, Trash2 } from "lucide-react";
import { memo, useCallback } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { getRootStore } from "@/stores";
import type {
  AreaZone,
  LineZone,
  SpotZone,
  Unit,
  UnitStatus,
  Zone,
} from "@/types";
import { getZoneColor, UNIT_STATUS_COLORS } from "@/types";

export interface UnitNodeData extends Record<string, unknown> {
  unit: Unit;
}

export type UnitNodeType = Node<UnitNodeData, "unit">;

const statusLabels: Record<UnitStatus, string> = {
  planned: "Planned",
  active: "Active",
  offline: "Offline",
  error: "Error",
};

export const UnitNode = memo(function UnitNode({
  data,
  selected,
}: NodeProps<UnitNodeType>) {
  const { unit } = data;
  const statusColors = UNIT_STATUS_COLORS[unit.status];
  const { unitStore, canvasStore, uiStore } = getRootStore();

  const handleOpenConfig = useCallback(() => {
    canvasStore.selectUnit(unit.id);
    uiStore.openPanel("unit-config");
  }, [unit.id, canvasStore, uiStore]);

  const handleDuplicate = useCallback(() => {
    const newPosition = {
      x: unit.position.x + 50,
      y: unit.position.y + 50,
    };
    const newUnit = unitStore.createUnit(newPosition, `${unit.name} (copy)`);
    canvasStore.selectUnit(newUnit.id);
    toast.success("Unit duplicated");
  }, [unit, unitStore, canvasStore]);

  const handleDelete = useCallback(() => {
    uiStore.showConfirmDialog(
      "Delete Unit",
      `Are you sure you want to delete "${unit.name}"?`,
      () => {
        unitStore.deleteUnit(unit.id);
        canvasStore.selectUnit(null);
        uiStore.closePanel("unit-config");
        toast.success("Unit deleted");
      }
    );
  }, [unit, unitStore, canvasStore, uiStore]);

  return (
    <>
      {/* Toolbar shown when selected */}
      <NodeToolbar
        className="flex items-center gap-1 rounded-lg border bg-background p-1 shadow-md"
        isVisible={selected}
        position={Position.Top}
      >
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              className="h-7 w-7"
              onClick={handleOpenConfig}
              size="icon"
              variant="ghost"
            >
              <Settings className="h-4 w-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Configure</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              className="h-7 w-7"
              onClick={handleDuplicate}
              size="icon"
              variant="ghost"
            >
              <Copy className="h-4 w-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Duplicate</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              className="h-7 w-7 text-destructive hover:text-destructive"
              onClick={handleDelete}
              size="icon"
              variant="ghost"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Delete</TooltipContent>
        </Tooltip>
      </NodeToolbar>

      {/* Zone overlays - rendered relative to node center */}
      {unit.zones?.length > 0 && (
        <svg
          className="pointer-events-none absolute"
          style={{
            left: "50%",
            top: "50%",
            transform: "translate(-50%, -50%)",
            overflow: "visible",
            width: 1,
            height: 1,
            zIndex: -2,
          }}
        >
          {unit.zones.map((zone: Zone) => (
            <ZoneOverlay key={zone.id} zone={zone} />
          ))}
        </svg>
      )}

      <div
        className={`relative flex flex-col items-center gap-1 rounded-lg border-2 bg-card p-3 shadow-sm transition-all duration-150 ${selected ? "border-primary ring-2 ring-primary/20" : "border-border"}hover:shadow-md`}
      >
        {/* Coverage radius visualization */}
        <div
          className="pointer-events-none absolute rounded-full border border-primary/20 bg-primary/10"
          style={{
            width: unit.coverageRadius * 2,
            height: unit.coverageRadius * 2,
            left: "50%",
            top: "50%",
            transform: "translate(-50%, -50%)",
            zIndex: -1,
          }}
        />

        {/* Unit icon */}
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
          <Droplets className="h-5 w-5 text-primary" />
        </div>

        {/* Unit name */}
        <span className="max-w-20 truncate font-medium text-foreground text-xs">
          {unit.name}
        </span>

        {/* Status badge */}
        <Badge
          className={`px-1.5 py-0 text-[10px] ${statusColors.bg} ${statusColors.text}`}
          variant="secondary"
        >
          {statusLabels[unit.status]}
        </Badge>
      </div>
    </>
  );
});

type ZoneOverlayProps = {
  zone: Zone;
};

function ZoneOverlay({ zone }: ZoneOverlayProps) {
  const colors = getZoneColor(zone.colorIndex);

  switch (zone.type) {
    case "area":
      return <AreaZoneOverlay colors={colors} zone={zone} />;
    case "spot":
      return <SpotZoneOverlay colors={colors} zone={zone} />;
    case "line":
      return <LineZoneOverlay colors={colors} zone={zone} />;
    default:
      return null;
  }
}

type AreaZoneOverlayProps = {
  zone: AreaZone;
  colors: { fill: string; stroke: string };
};

function AreaZoneOverlay({ zone, colors }: AreaZoneOverlayProps) {
  if (zone.points.length < 3) {
    return null;
  }

  const points = zone.points.map((p) => `${p.x},${p.y}`).join(" ");

  return (
    <polygon
      fill={colors.fill}
      opacity={zone.enabled ? 1 : 0.3}
      points={points}
      stroke={colors.stroke}
      strokeDasharray={zone.enabled ? undefined : "4,4"}
      strokeWidth={2}
    />
  );
}

type SpotZoneOverlayProps = {
  zone: SpotZone;
  colors: { fill: string; stroke: string };
};

function SpotZoneOverlay({ zone, colors }: SpotZoneOverlayProps) {
  return (
    <g opacity={zone.enabled ? 1 : 0.3}>
      {zone.targets.map((target) => (
        <circle
          cx={target.x}
          cy={target.y}
          fill={colors.fill}
          key={`${zone.id}-${target.x}-${target.y}`}
          r={target.radius}
          stroke={colors.stroke}
          strokeDasharray={zone.enabled ? undefined : "4,4"}
          strokeWidth={2}
        />
      ))}
    </g>
  );
}

type LineZoneOverlayProps = {
  zone: LineZone;
  colors: { fill: string; stroke: string };
};

function LineZoneOverlay({ zone, colors }: LineZoneOverlayProps) {
  if (zone.path.length < 2) {
    return null;
  }

  const points = zone.path.map((p) => `${p.x},${p.y}`).join(" ");

  return (
    <polyline
      fill="none"
      opacity={zone.enabled ? 1 : 0.3}
      points={points}
      stroke={colors.stroke}
      strokeDasharray={zone.enabled ? undefined : "4,4"}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={zone.width}
    />
  );
}
