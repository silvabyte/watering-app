import {
  ArrowLeft,
  CircleDot,
  Clock,
  Pentagon,
  Spline,
  Trash2,
} from "lucide-react";
import { observer } from "mobx-react-lite";
import { toast } from "sonner";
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
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { getRootStore } from "@/stores";
import type { DayOfWeek, Zone, ZoneType } from "@/types";
import { getZoneColor, ZONE_COLORS } from "@/types";

const zoneTypeIcons: Record<ZoneType, React.ReactNode> = {
  area: <Pentagon className="h-4 w-4" />,
  spot: <CircleDot className="h-4 w-4" />,
  line: <Spline className="h-4 w-4" />,
};

const zoneTypeLabels: Record<ZoneType, string> = {
  area: "Area Zone",
  spot: "Spot Zone",
  line: "Line Zone",
};

const dayLabels: Record<DayOfWeek, { short: string; full: string }> = {
  0: { short: "S", full: "Sunday" },
  1: { short: "M", full: "Monday" },
  2: { short: "T", full: "Tuesday" },
  3: { short: "W", full: "Wednesday" },
  4: { short: "T", full: "Thursday" },
  5: { short: "F", full: "Friday" },
  6: { short: "S", full: "Saturday" },
};

export const ZonePanel = observer(function ZonePanel() {
  const { canvasStore, unitStore, uiStore } = getRootStore();

  const isOpen = uiStore.isPanelOpen("zone-config");
  const selectedUnitId = canvasStore.selectedUnitId;
  const selectedZoneId = canvasStore.selectedZoneId;

  const selectedUnit = selectedUnitId
    ? unitStore.getUnit(selectedUnitId)
    : null;
  const selectedZone = selectedUnit?.zones.find(
    (z: Zone) => z.id === selectedZoneId
  );

  const handleClose = () => {
    uiStore.closePanel("zone-config");
    canvasStore.selectZone(null);
  };

  const handleBack = () => {
    uiStore.closePanel("zone-config");
    canvasStore.selectZone(null);
    uiStore.openPanel("unit-config");
  };

  const handleNameChange = (name: string) => {
    if (selectedUnitId && selectedZoneId) {
      unitStore.updateZone(selectedUnitId, selectedZoneId, { name });
    }
  };

  const handleColorChange = (colorIndex: number) => {
    if (selectedUnitId && selectedZoneId) {
      unitStore.updateZone(selectedUnitId, selectedZoneId, { colorIndex });
    }
  };

  const handleScheduleEnabledChange = (enabled: boolean) => {
    if (selectedUnitId && selectedZoneId && selectedZone) {
      unitStore.updateZone(selectedUnitId, selectedZoneId, {
        schedule: { ...selectedZone.schedule, enabled },
      });
    }
  };

  const handleStartTimeChange = (startTime: string) => {
    if (selectedUnitId && selectedZoneId && selectedZone) {
      unitStore.updateZone(selectedUnitId, selectedZoneId, {
        schedule: { ...selectedZone.schedule, startTime },
      });
    }
  };

  const handleDurationChange = (value: number[]) => {
    if (
      selectedUnitId &&
      selectedZoneId &&
      selectedZone &&
      value[0] !== undefined
    ) {
      unitStore.updateZone(selectedUnitId, selectedZoneId, {
        schedule: { ...selectedZone.schedule, duration: value[0] },
      });
    }
  };

  const handleDaysChange = (days: string[]) => {
    if (selectedUnitId && selectedZoneId && selectedZone) {
      const daysOfWeek = days.map((d) => Number.parseInt(d, 10) as DayOfWeek);
      unitStore.updateZone(selectedUnitId, selectedZoneId, {
        schedule: { ...selectedZone.schedule, daysOfWeek },
      });
    }
  };

  const handleDelete = () => {
    if (selectedUnitId && selectedZoneId && selectedZone) {
      uiStore.showConfirmDialog(
        "Delete Zone",
        `Are you sure you want to delete "${selectedZone.name}"? This action cannot be undone.`,
        () => {
          unitStore.deleteZone(selectedUnitId, selectedZoneId);
          handleClose();
          toast.success("Zone deleted");
        }
      );
    }
  };

  if (!(selectedZone && selectedUnit)) {
    return null;
  }

  const colors = getZoneColor(selectedZone.colorIndex);

  return (
    <Sheet onOpenChange={(open) => !open && handleClose()} open={isOpen}>
      <SheetContent className="flex w-80 flex-col p-0 sm:w-96">
        <SheetHeader className="p-4 pb-2">
          <div className="flex items-center gap-2">
            <Button
              className="h-8 w-8"
              onClick={handleBack}
              size="icon"
              variant="ghost"
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div className="flex-1">
              <SheetTitle className="flex items-center gap-2 text-lg">
                <div
                  className="flex h-6 w-6 items-center justify-center rounded"
                  style={{ backgroundColor: colors.fill }}
                >
                  <span style={{ color: colors.stroke }}>
                    {zoneTypeIcons[selectedZone.type]}
                  </span>
                </div>
                Zone Configuration
              </SheetTitle>
              <SheetDescription>
                {zoneTypeLabels[selectedZone.type]} for {selectedUnit.name}
              </SheetDescription>
            </div>
          </div>
        </SheetHeader>

        <ScrollArea className="flex-1">
          <div className="space-y-6 p-4">
            {/* Basic Info */}
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="zone-name">Name</Label>
                <Input
                  id="zone-name"
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="Zone name"
                  value={selectedZone.name}
                />
              </div>

              {/* Color Selection */}
              <div className="space-y-2">
                <Label>Color</Label>
                <div className="flex flex-wrap gap-2">
                  {ZONE_COLORS.map((color, index) => (
                    <button
                      className={`h-8 w-8 rounded-full border-2 transition-all ${
                        selectedZone.colorIndex === index
                          ? "scale-110 border-foreground"
                          : "border-transparent hover:scale-105"
                      }`}
                      key={index}
                      onClick={() => handleColorChange(index)}
                      style={{ backgroundColor: color.stroke }}
                      title={color.name}
                      type="button"
                    />
                  ))}
                </div>
              </div>
            </div>

            <Separator />

            {/* Schedule */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-muted-foreground" />
                  <Label>Watering Schedule</Label>
                </div>
                <Switch
                  checked={selectedZone.schedule.enabled}
                  onCheckedChange={handleScheduleEnabledChange}
                />
              </div>

              {selectedZone.schedule.enabled && (
                <div className="space-y-4 border-muted border-l-2 pl-6">
                  {/* Start Time */}
                  <div className="space-y-2">
                    <Label htmlFor="start-time">Start Time</Label>
                    <Input
                      className="w-32"
                      id="start-time"
                      onChange={(e) => handleStartTimeChange(e.target.value)}
                      type="time"
                      value={selectedZone.schedule.startTime}
                    />
                  </div>

                  {/* Duration */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label>Duration</Label>
                      <span className="text-muted-foreground text-sm">
                        {selectedZone.schedule.duration} min
                      </span>
                    </div>
                    <Slider
                      className="py-2"
                      max={60}
                      min={1}
                      onValueChange={handleDurationChange}
                      step={1}
                      value={[selectedZone.schedule.duration]}
                    />
                  </div>

                  {/* Days of Week */}
                  <div className="space-y-2">
                    <Label>Days</Label>
                    <ToggleGroup
                      className="flex-wrap justify-start"
                      onValueChange={handleDaysChange}
                      type="multiple"
                      value={selectedZone.schedule.daysOfWeek.map((d) =>
                        d.toString()
                      )}
                    >
                      {([0, 1, 2, 3, 4, 5, 6] as DayOfWeek[]).map((day) => (
                        <ToggleGroupItem
                          aria-label={dayLabels[day].full}
                          className="h-8 w-8 p-0 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
                          key={day}
                          value={day.toString()}
                        >
                          {dayLabels[day].short}
                        </ToggleGroupItem>
                      ))}
                    </ToggleGroup>
                    <p className="text-muted-foreground text-xs">
                      {selectedZone.schedule.daysOfWeek.length === 7
                        ? "Every day"
                        : selectedZone.schedule.daysOfWeek.length === 0
                          ? "No days selected"
                          : [...selectedZone.schedule.daysOfWeek]
                              .sort((a, b) => a - b)
                              .map((d) => dayLabels[d].full)
                              .join(", ")}
                    </p>
                  </div>
                </div>
              )}

              {!selectedZone.schedule.enabled && (
                <p className="text-muted-foreground text-sm">
                  Enable the schedule to set watering times for this zone.
                </p>
              )}
            </div>

            <Separator />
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
            Delete Zone
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
});
