import { observer } from 'mobx-react-lite';
import { Trash2, Link, Pentagon, CircleDot, Spline, ChevronRight, Clock } from 'lucide-react';
import { toast } from 'sonner';
import type { CanvasTool, Zone, ZoneType } from '@/types';
import { getZoneColor } from '@/types';
import {
  useCanvasStore,
  useUnitStore,
  useUIStore,
  useUserStore,
} from '@/stores/StoreProvider';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import { ScrollArea } from '@/components/ui/scroll-area';
import { UNIT_STATUS_COLORS, type UnitStatus } from '@/types';

const statusLabels: Record<UnitStatus, string> = {
  planned: 'Planned',
  active: 'Active',
  offline: 'Offline',
  error: 'Error',
};

const zoneTypeIcons: Record<ZoneType, React.ReactNode> = {
  area: <Pentagon className="h-4 w-4" />,
  spot: <CircleDot className="h-4 w-4" />,
  line: <Spline className="h-4 w-4" />,
};

const zoneTypeLabels: Record<ZoneType, string> = {
  area: 'Area',
  spot: 'Spot',
  line: 'Line',
};

export const UnitPanel = observer(function UnitPanel() {
  const canvasStore = useCanvasStore();
  const unitStore = useUnitStore();
  const uiStore = useUIStore();
  const userStore = useUserStore();

  const isOpen = uiStore.isPanelOpen('unit-config');
  const selectedUnit = canvasStore.selectedUnitId
    ? unitStore.getUnit(canvasStore.selectedUnitId)
    : null;

  const measurementUnit = userStore.measurementUnit;
  const unitLabel = measurementUnit === 'feet' ? 'ft' : 'm';

  const handleClose = () => {
    uiStore.closePanel('unit-config');
  };

  const handleNameChange = (name: string) => {
    if (selectedUnit) {
      unitStore.updateUnit(selectedUnit.id, { name });
    }
  };

  const handleRadiusChange = (value: number[]) => {
    if (selectedUnit) {
      unitStore.updateUnit(selectedUnit.id, { coverageRadius: value[0] });
    }
  };

  const handleDelete = () => {
    if (selectedUnit) {
      uiStore.showConfirmDialog(
        'Delete Unit',
        `Are you sure you want to delete "${selectedUnit.name}"? This will also delete all zones. This action cannot be undone.`,
        () => {
          unitStore.deleteUnit(selectedUnit.id);
          canvasStore.selectUnit(null);
          uiStore.closePanel('unit-config');
          toast.success('Unit deleted');
        }
      );
    }
  };

  const handleToggleZone = (zoneId: string) => {
    if (selectedUnit) {
      unitStore.toggleZoneEnabled(selectedUnit.id, zoneId);
    }
  };

  const handleDeleteZone = (zoneId: string) => {
    if (selectedUnit) {
      const zone = (selectedUnit.zones ?? []).find((z: Zone) => z.id === zoneId);
      uiStore.showConfirmDialog(
        'Delete Zone',
        `Are you sure you want to delete "${zone?.name ?? 'this zone'}"?`,
        () => {
          unitStore.deleteZone(selectedUnit.id, zoneId);
          toast.success('Zone deleted');
        }
      );
    }
  };

  const handleOpenZone = (zoneId: string) => {
    canvasStore.selectZone(zoneId);
    uiStore.openPanel('zone-config');
  };

  const handleStartDrawing = (tool: CanvasTool) => {
    canvasStore.setTool(tool);
    uiStore.closePanel('unit-config');
    toast.info(`Click on the canvas to start drawing. Double-click to finish.`);
  };

  if (!selectedUnit) {
    return null;
  }

  const statusColors = UNIT_STATUS_COLORS[selectedUnit.status];

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <SheetContent className="w-80 sm:w-96 p-0 flex flex-col">
        <SheetHeader className="p-4 pb-2">
          <div className="flex items-center justify-between">
            <SheetTitle className="text-lg">Unit Configuration</SheetTitle>
            <Badge
              variant="secondary"
              className={`${statusColors.bg} ${statusColors.text}`}
            >
              {statusLabels[selectedUnit.status]}
            </Badge>
          </div>
          <SheetDescription>
            Configure this watering unit's settings and zones.
          </SheetDescription>
        </SheetHeader>

        <ScrollArea className="flex-1">
          <div className="p-4 space-y-6">
            {/* Basic Info */}
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="unit-name">Name</Label>
                <Input
                  id="unit-name"
                  value={selectedUnit.name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="Unit name"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>Coverage Radius</Label>
                  <span className="text-sm text-muted-foreground">
                    {selectedUnit.coverageRadius} {unitLabel}
                  </span>
                </div>
                <Slider
                  value={[selectedUnit.coverageRadius]}
                  onValueChange={handleRadiusChange}
                  min={5}
                  max={60}
                  step={5}
                  className="py-2"
                />
              </div>
            </div>

            <Separator />

            {/* Zones */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label>Watering Zones</Label>
                <span className="text-xs text-muted-foreground">
                  {(selectedUnit.zones ?? []).length} zone{(selectedUnit.zones ?? []).length !== 1 ? 's' : ''}
                </span>
              </div>

              {/* Add Zone Buttons */}
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1"
                  onClick={() => handleStartDrawing('draw-area')}
                >
                  <Pentagon className="mr-1 h-3 w-3" />
                  Area
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1"
                  onClick={() => handleStartDrawing('add-spots')}
                >
                  <CircleDot className="mr-1 h-3 w-3" />
                  Spots
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1"
                  onClick={() => handleStartDrawing('draw-line')}
                >
                  <Spline className="mr-1 h-3 w-3" />
                  Line
                </Button>
              </div>

              {(selectedUnit.zones ?? []).length === 0 ? (
                <div className="text-sm text-muted-foreground py-4 text-center border rounded-lg border-dashed">
                  No zones yet. Click a button above to start drawing.
                </div>
              ) : (
                <div className="space-y-2">
                  {(selectedUnit.zones ?? []).map((zone: Zone) => (
                    <ZoneItem
                      key={zone.id}
                      zone={zone}
                      onToggle={() => handleToggleZone(zone.id)}
                      onDelete={() => handleDeleteZone(zone.id)}
                      onOpen={() => handleOpenZone(zone.id)}
                    />
                  ))}
                </div>
              )}
            </div>

            <Separator />

            {/* Hardware Link */}
            <div className="space-y-3">
              <Label>Hardware Connection</Label>
              {selectedUnit.hardwareId ? (
                <div className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <p className="text-sm font-medium">Connected</p>
                    <p className="text-xs text-muted-foreground">
                      ID: {selectedUnit.hardwareId}
                    </p>
                  </div>
                  <Button variant="outline" size="sm">
                    Unlink
                  </Button>
                </div>
              ) : (
                <Button variant="outline" className="w-full" disabled>
                  <Link className="mr-2 h-4 w-4" />
                  Link Hardware (Coming Soon)
                </Button>
              )}
            </div>
          </div>
        </ScrollArea>

        {/* Footer Actions */}
        <div className="p-4 border-t">
          <Button
            variant="destructive"
            className="w-full"
            onClick={handleDelete}
          >
            <Trash2 className="mr-2 h-4 w-4" />
            Delete Unit
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
});

interface ZoneItemProps {
  zone: Zone;
  onToggle: () => void;
  onDelete: () => void;
  onOpen: () => void;
}

function ZoneItem({ zone, onToggle, onDelete, onOpen }: ZoneItemProps) {
  const colors = getZoneColor(zone.colorIndex);
  const hasSchedule = zone.schedule.enabled;

  return (
    <div className="flex items-center justify-between p-2 border rounded-lg hover:bg-muted/50 transition-colors">
      <button
        className="flex items-center gap-2 flex-1 text-left"
        onClick={onOpen}
      >
        <div
          className="w-6 h-6 rounded flex items-center justify-center"
          style={{ backgroundColor: colors.fill }}
        >
          <span style={{ color: colors.stroke }}>{zoneTypeIcons[zone.type]}</span>
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium truncate">{zone.name}</p>
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <span className="capitalize">{zoneTypeLabels[zone.type]}</span>
            {hasSchedule && (
              <>
                <span>·</span>
                <Clock className="h-3 w-3" />
                <span>{zone.schedule.startTime}</span>
              </>
            )}
          </div>
        </div>
        <ChevronRight className="h-4 w-4 text-muted-foreground" />
      </button>
      <div className="flex items-center gap-2 ml-2">
        <Switch
          checked={zone.enabled}
          onCheckedChange={onToggle}
          aria-label="Toggle zone"
        />
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 text-muted-foreground hover:text-destructive"
          onClick={(e) => {
            e.stopPropagation();
            onDelete();
          }}
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
