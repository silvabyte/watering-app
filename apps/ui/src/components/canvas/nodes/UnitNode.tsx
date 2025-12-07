import { memo, useCallback } from 'react';
import { Handle, Position, NodeToolbar, type Node, type NodeProps } from '@xyflow/react';
import { Droplets, Settings, Trash2, Copy } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { useUnitStore, useCanvasStore, useUIStore } from '@/stores/StoreProvider';
import type { Unit, UnitStatus, Zone, AreaZone, SpotZone, LineZone } from '@/types';
import { UNIT_STATUS_COLORS, getZoneColor } from '@/types';

export interface UnitNodeData extends Record<string, unknown> {
  unit: Unit;
}

export type UnitNodeType = Node<UnitNodeData, 'unit'>;

const statusLabels: Record<UnitStatus, string> = {
  planned: 'Planned',
  active: 'Active',
  offline: 'Offline',
  error: 'Error',
};

export const UnitNode = memo(function UnitNode({ data, selected }: NodeProps<UnitNodeType>) {
  const { unit } = data;
  const statusColors = UNIT_STATUS_COLORS[unit.status];
  const unitStore = useUnitStore();
  const canvasStore = useCanvasStore();
  const uiStore = useUIStore();

  const handleOpenConfig = useCallback(() => {
    canvasStore.selectUnit(unit.id);
    uiStore.openPanel('unit-config');
  }, [unit.id, canvasStore, uiStore]);

  const handleDuplicate = useCallback(() => {
    const newPosition = {
      x: unit.position.x + 50,
      y: unit.position.y + 50,
    };
    const newUnit = unitStore.createUnit(newPosition, `${unit.name} (copy)`);
    canvasStore.selectUnit(newUnit.id);
    toast.success('Unit duplicated');
  }, [unit, unitStore, canvasStore]);

  const handleDelete = useCallback(() => {
    uiStore.showConfirmDialog(
      'Delete Unit',
      `Are you sure you want to delete "${unit.name}"?`,
      () => {
        unitStore.deleteUnit(unit.id);
        canvasStore.selectUnit(null);
        uiStore.closePanel('unit-config');
        toast.success('Unit deleted');
      }
    );
  }, [unit, unitStore, canvasStore, uiStore]);

  return (
    <>
      {/* Toolbar shown when selected */}
      <NodeToolbar
        isVisible={selected}
        position={Position.Top}
        className="flex items-center gap-1 p-1 bg-background border rounded-lg shadow-md"
      >
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={handleOpenConfig}
            >
              <Settings className="h-4 w-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Configure</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={handleDuplicate}
            >
              <Copy className="h-4 w-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Duplicate</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-destructive hover:text-destructive"
              onClick={handleDelete}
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
          className="absolute pointer-events-none"
          style={{
            left: '50%',
            top: '50%',
            transform: 'translate(-50%, -50%)',
            overflow: 'visible',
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
        className={`
          relative flex flex-col items-center gap-1 p-3 rounded-lg border-2 bg-card shadow-sm
          transition-all duration-150
          ${selected ? 'border-primary ring-2 ring-primary/20' : 'border-border'}
          hover:shadow-md
        `}
      >
        {/* Coverage radius visualization */}
        <div
          className="absolute rounded-full bg-primary/10 border border-primary/20 pointer-events-none"
          style={{
            width: unit.coverageRadius * 2,
            height: unit.coverageRadius * 2,
            left: '50%',
            top: '50%',
            transform: 'translate(-50%, -50%)',
            zIndex: -1,
          }}
        />

        {/* Unit icon */}
        <div className="flex items-center justify-center w-10 h-10 rounded-full bg-primary/10">
          <Droplets className="w-5 h-5 text-primary" />
        </div>

        {/* Unit name */}
        <span className="text-xs font-medium text-foreground max-w-20 truncate">
          {unit.name}
        </span>

        {/* Status badge */}
        <Badge
          variant="secondary"
          className={`text-[10px] px-1.5 py-0 ${statusColors.bg} ${statusColors.text}`}
        >
          {statusLabels[unit.status]}
        </Badge>

        {/* Connection handles (for future edge connections) */}
        <Handle
          type="source"
          position={Position.Right}
          className="!w-2 !h-2 !bg-primary !border-background"
        />
        <Handle
          type="target"
          position={Position.Left}
          className="!w-2 !h-2 !bg-primary !border-background"
        />
      </div>
    </>
  );
});

interface ZoneOverlayProps {
  zone: Zone;
}

function ZoneOverlay({ zone }: ZoneOverlayProps) {
  const colors = getZoneColor(zone.colorIndex);

  switch (zone.type) {
    case 'area':
      return <AreaZoneOverlay zone={zone} colors={colors} />;
    case 'spot':
      return <SpotZoneOverlay zone={zone} colors={colors} />;
    case 'line':
      return <LineZoneOverlay zone={zone} colors={colors} />;
    default:
      return null;
  }
}

interface AreaZoneOverlayProps {
  zone: AreaZone;
  colors: { fill: string; stroke: string };
}

function AreaZoneOverlay({ zone, colors }: AreaZoneOverlayProps) {
  if (zone.points.length < 3) return null;

  const points = zone.points.map(p => `${p.x},${p.y}`).join(' ');

  return (
    <polygon
      points={points}
      fill={colors.fill}
      stroke={colors.stroke}
      strokeWidth={2}
      opacity={zone.enabled ? 1 : 0.3}
      strokeDasharray={zone.enabled ? undefined : '4,4'}
    />
  );
}

interface SpotZoneOverlayProps {
  zone: SpotZone;
  colors: { fill: string; stroke: string };
}

function SpotZoneOverlay({ zone, colors }: SpotZoneOverlayProps) {
  return (
    <g opacity={zone.enabled ? 1 : 0.3}>
      {zone.targets.map((target, i) => (
        <circle
          key={i}
          cx={target.x}
          cy={target.y}
          r={target.radius}
          fill={colors.fill}
          stroke={colors.stroke}
          strokeWidth={2}
          strokeDasharray={zone.enabled ? undefined : '4,4'}
        />
      ))}
    </g>
  );
}

interface LineZoneOverlayProps {
  zone: LineZone;
  colors: { fill: string; stroke: string };
}

function LineZoneOverlay({ zone, colors }: LineZoneOverlayProps) {
  if (zone.path.length < 2) return null;

  const points = zone.path.map(p => `${p.x},${p.y}`).join(' ');

  return (
    <polyline
      points={points}
      fill="none"
      stroke={colors.stroke}
      strokeWidth={zone.width}
      strokeLinecap="round"
      strokeLinejoin="round"
      opacity={zone.enabled ? 1 : 0.3}
      strokeDasharray={zone.enabled ? undefined : '4,4'}
    />
  );
}
