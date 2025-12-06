import { memo } from 'react';
import { Handle, Position, type Node, type NodeProps } from '@xyflow/react';
import { Droplets } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import type { Unit, UnitStatus } from '@/types';
import { UNIT_STATUS_COLORS } from '@/types';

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

  return (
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
  );
});
