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
import type { Unit, UnitStatus, WateringPattern, AreaPattern, SpotPattern, LinePattern } from '@/types';
import { UNIT_STATUS_COLORS, PATTERN_COLORS } from '@/types';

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

  // Get enabled patterns
  const enabledPatterns = unit.patterns.filter(p => p.enabled);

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

      {/* Pattern overlays - rendered relative to node center */}
      {enabledPatterns.length > 0 && (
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
          {enabledPatterns.map((pattern) => (
            <PatternOverlay key={pattern.id} pattern={pattern} />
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

interface PatternOverlayProps {
  pattern: WateringPattern;
}

function PatternOverlay({ pattern }: PatternOverlayProps) {
  const colors = PATTERN_COLORS[pattern.type];

  switch (pattern.type) {
    case 'area':
      return <AreaPatternOverlay pattern={pattern} colors={colors} />;
    case 'spot':
      return <SpotPatternOverlay pattern={pattern} colors={colors} />;
    case 'line':
      return <LinePatternOverlay pattern={pattern} colors={colors} />;
    default:
      return null;
  }
}

interface AreaPatternOverlayProps {
  pattern: AreaPattern;
  colors: { fill: string; stroke: string };
}

function AreaPatternOverlay({ pattern, colors }: AreaPatternOverlayProps) {
  if (pattern.points.length < 3) return null;

  const points = pattern.points.map(p => `${p.x},${p.y}`).join(' ');

  return (
    <polygon
      points={points}
      fill={colors.fill}
      stroke={colors.stroke}
      strokeWidth={2}
    />
  );
}

interface SpotPatternOverlayProps {
  pattern: SpotPattern;
  colors: { fill: string; stroke: string };
}

function SpotPatternOverlay({ pattern, colors }: SpotPatternOverlayProps) {
  return (
    <g>
      {pattern.targets.map((target, i) => (
        <circle
          key={i}
          cx={target.x}
          cy={target.y}
          r={target.radius}
          fill={colors.fill}
          stroke={colors.stroke}
          strokeWidth={2}
        />
      ))}
    </g>
  );
}

interface LinePatternOverlayProps {
  pattern: LinePattern;
  colors: { fill: string; stroke: string };
}

function LinePatternOverlay({ pattern, colors }: LinePatternOverlayProps) {
  if (pattern.path.length < 2) return null;

  const points = pattern.path.map(p => `${p.x},${p.y}`).join(' ');

  return (
    <polyline
      points={points}
      fill="none"
      stroke={colors.stroke}
      strokeWidth={pattern.width}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
}
