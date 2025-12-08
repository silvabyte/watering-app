import {
  ChevronRight,
  CircleDot,
  Clock,
  Link,
  Pentagon,
  Spline,
  Trash2,
} from "lucide-react";
import { observer } from "mobx-react-lite";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { getRootStore } from "@/stores";
import type { CanvasTool, Zone, ZoneType } from "@/types";
import { getZoneColor, UNIT_STATUS_COLORS, type UnitStatus } from "@/types";

const statusLabels: Record<UnitStatus, string> = {
  planned: "Planned",
  active: "Active",
  offline: "Offline",
  error: "Error",
};

const zoneTypeIcons: Record<ZoneType, React.ReactNode> = {
  area: <Pentagon className="h-4 w-4" />,
  spot: <CircleDot className="h-4 w-4" />,
  line: <Spline className="h-4 w-4" />,
};

const zoneTypeLabels: Record<ZoneType, string> = {
  area: "Area",
  spot: "Spot",
  line: "Line",
};

export const UnitPanel = observer(function UnitPanel() {
  const { canvasStore, unitStore, uiStore, userStore } = getRootStore();

  const isOpen = uiStore.isPanelOpen("unit-config");
  const selectedUnit = canvasStore.selectedUnitId
    ? unitStore.getUnit(canvasStore.selectedUnitId)
    : null;

  const measurementUnit = userStore.measurementUnit;
  const unitLabel = measurementUnit === "feet" ? "ft" : "m";

  const handleClose = () => {
    uiStore.closePanel("unit-config");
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
        "Delete Unit",
        `Are you sure you want to delete "${selectedUnit.name}"? This will also delete all zones. This action cannot be undone.`,
        () => {
          unitStore.deleteUnit(selectedUnit.id);
          canvasStore.selectUnit(null);
          uiStore.closePanel("unit-config");
          toast.success("Unit deleted");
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
      const zone = (selectedUnit.zones ?? []).find(
        (z: Zone) => z.id === zoneId
      );
      uiStore.showConfirmDialog(
        "Delete Zone",
        `Are you sure you want to delete "${zone?.name ?? "this zone"}"?`,
        () => {
          unitStore.deleteZone(selectedUnit.id, zoneId);
          toast.success("Zone deleted");
        }
      );
    }
  };

  const handleOpenZone = (zoneId: string) => {
    canvasStore.selectZone(zoneId);
    uiStore.openPanel("zone-config");
  };

  const handleStartDrawing = (tool: CanvasTool) => {
    canvasStore.setTool(tool);
    uiStore.closePanel("unit-config");
    toast.info("Click on the canvas to start drawing. Double-click to finish.");
  };

  if (!selectedUnit) {
    return null;
  }

  const statusColors = UNIT_STATUS_COLORS[selectedUnit.status];

  return (
    <Sheet onOpenChange={(open) => !open && handleClose()} open={isOpen}>
      <SheetContent className="flex w-80 flex-col p-0 sm:w-96">
        <SheetHeader className="p-4 pb-2">
          <div className="flex items-center justify-between">
            <SheetTitle className="text-lg">Unit Configuration</SheetTitle>
            <Badge
              className={`${statusColors.bg} ${statusColors.text}`}
              variant="secondary"
            >
              {statusLabels[selectedUnit.status]}
            </Badge>
          </div>
          <SheetDescription>
            Configure this watering unit's settings and zones.
          </SheetDescription>
        </SheetHeader>

        <ScrollArea className="flex-1">
          <div className="space-y-6 p-4">
            {/* Basic Info */}
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="unit-name">Name</Label>
                <Input
                  id="unit-name"
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="Unit name"
                  value={selectedUnit.name}
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>Coverage Radius</Label>
                  <span className="text-muted-foreground text-sm">
                    {selectedUnit.coverageRadius} {unitLabel}
                  </span>
                </div>
                <Slider
                  className="py-2"
                  max={60}
                  min={5}
                  onValueChange={handleRadiusChange}
                  step={5}
                  value={[selectedUnit.coverageRadius]}
                />
              </div>
            </div>

            <Separator />

            {/* Zones */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label>Watering Zones</Label>
                <span className="text-muted-foreground text-xs">
                  {(selectedUnit.zones ?? []).length} zone
                  {(selectedUnit.zones ?? []).length !== 1 ? "s" : ""}
                </span>
              </div>

              {/* Add Zone Buttons */}
              <div className="flex gap-2">
                <Button
                  className="flex-1"
                  onClick={() => handleStartDrawing("draw-area")}
                  size="sm"
                  variant="outline"
                >
                  <Pentagon className="mr-1 h-3 w-3" />
                  Area
                </Button>
                <Button
                  className="flex-1"
                  onClick={() => handleStartDrawing("add-spots")}
                  size="sm"
                  variant="outline"
                >
                  <CircleDot className="mr-1 h-3 w-3" />
                  Spots
                </Button>
                <Button
                  className="flex-1"
                  onClick={() => handleStartDrawing("draw-line")}
                  size="sm"
                  variant="outline"
                >
                  <Spline className="mr-1 h-3 w-3" />
                  Line
                </Button>
              </div>

              {(selectedUnit.zones ?? []).length === 0 ? (
                <div className="rounded-lg border border-dashed py-4 text-center text-muted-foreground text-sm">
                  No zones yet. Click a button above to start drawing.
                </div>
              ) : (
                <div className="space-y-2">
                  {(selectedUnit.zones ?? []).map((zone: Zone) => (
                    <ZoneItem
                      key={zone.id}
                      onDelete={() => handleDeleteZone(zone.id)}
                      onOpen={() => handleOpenZone(zone.id)}
                      onToggle={() => handleToggleZone(zone.id)}
                      zone={zone}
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
                <div className="flex items-center justify-between rounded-lg border p-3">
                  <div>
                    <p className="font-medium text-sm">Connected</p>
                    <p className="text-muted-foreground text-xs">
                      ID: {selectedUnit.hardwareId}
                    </p>
                  </div>
                  <Button size="sm" variant="outline">
                    Unlink
                  </Button>
                </div>
              ) : (
                <Button className="w-full" disabled variant="outline">
                  <Link className="mr-2 h-4 w-4" />
                  Link Hardware (Coming Soon)
                </Button>
              )}
            </div>
          </div>
        </ScrollArea>

        {/* Footer Actions */}
        <div className="border-t p-4">
          <Button
            className="w-full"
            onClick={handleDelete}
            variant="destructive"
          >
            <Trash2 className="mr-2 h-4 w-4" />
            Delete Unit
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
});

type ZoneItemProps = {
  zone: Zone;
  onToggle: () => void;
  onDelete: () => void;
  onOpen: () => void;
};

function ZoneItem({ zone, onToggle, onDelete, onOpen }: ZoneItemProps) {
  const colors = getZoneColor(zone.colorIndex);
  const hasSchedule = zone.schedule.enabled;

  return (
    <div className="flex items-center justify-between rounded-lg border p-2 transition-colors hover:bg-muted/50">
      <button
        className="flex flex-1 items-center gap-2 text-left"
        onClick={onOpen}
        type="button"
      >
        <div
          className="flex h-6 w-6 items-center justify-center rounded"
          style={{ backgroundColor: colors.fill }}
        >
          <span style={{ color: colors.stroke }}>
            {zoneTypeIcons[zone.type]}
          </span>
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium text-sm">{zone.name}</p>
          <div className="flex items-center gap-1 text-muted-foreground text-xs">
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
      <div className="ml-2 flex items-center gap-2">
        <Switch
          aria-label="Toggle zone"
          checked={zone.enabled}
          onCheckedChange={onToggle}
        />
        <Button
          className="h-8 w-8 text-muted-foreground hover:text-destructive"
          onClick={(e) => {
            e.stopPropagation();
            onDelete();
          }}
          size="icon"
          variant="ghost"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
