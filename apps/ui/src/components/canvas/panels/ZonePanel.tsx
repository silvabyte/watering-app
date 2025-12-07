import { observer } from 'mobx-react-lite';
import { ArrowLeft, Trash2, Pentagon, CircleDot, Spline, Clock } from 'lucide-react';
import { toast } from 'sonner';
import type { Zone, ZoneType, DayOfWeek } from '@/types';
import { getZoneColor, ZONE_COLORS } from '@/types';
import {
  useCanvasStore,
  useUnitStore,
  useUIStore,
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
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Slider } from '@/components/ui/slider';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';

const zoneTypeIcons: Record<ZoneType, React.ReactNode> = {
  area: <Pentagon className="h-4 w-4" />,
  spot: <CircleDot className="h-4 w-4" />,
  line: <Spline className="h-4 w-4" />,
};

const zoneTypeLabels: Record<ZoneType, string> = {
  area: 'Area Zone',
  spot: 'Spot Zone',
  line: 'Line Zone',
};

const dayLabels: Record<DayOfWeek, { short: string; full: string }> = {
  0: { short: 'S', full: 'Sunday' },
  1: { short: 'M', full: 'Monday' },
  2: { short: 'T', full: 'Tuesday' },
  3: { short: 'W', full: 'Wednesday' },
  4: { short: 'T', full: 'Thursday' },
  5: { short: 'F', full: 'Friday' },
  6: { short: 'S', full: 'Saturday' },
};

export const ZonePanel = observer(function ZonePanel() {
  const canvasStore = useCanvasStore();
  const unitStore = useUnitStore();
  const uiStore = useUIStore();

  const isOpen = uiStore.isPanelOpen('zone-config');
  const selectedUnitId = canvasStore.selectedUnitId;
  const selectedZoneId = canvasStore.selectedZoneId;

  const selectedUnit = selectedUnitId ? unitStore.getUnit(selectedUnitId) : null;
  const selectedZone = selectedUnit?.zones.find((z: Zone) => z.id === selectedZoneId);

  const handleClose = () => {
    uiStore.closePanel('zone-config');
    canvasStore.selectZone(null);
  };

  const handleBack = () => {
    uiStore.closePanel('zone-config');
    canvasStore.selectZone(null);
    uiStore.openPanel('unit-config');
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
    if (selectedUnitId && selectedZoneId && selectedZone && value[0] !== undefined) {
      unitStore.updateZone(selectedUnitId, selectedZoneId, {
        schedule: { ...selectedZone.schedule, duration: value[0] },
      });
    }
  };

  const handleDaysChange = (days: string[]) => {
    if (selectedUnitId && selectedZoneId && selectedZone) {
      const daysOfWeek = days.map(d => parseInt(d, 10) as DayOfWeek);
      unitStore.updateZone(selectedUnitId, selectedZoneId, {
        schedule: { ...selectedZone.schedule, daysOfWeek },
      });
    }
  };

  const handleDelete = () => {
    if (selectedUnitId && selectedZoneId && selectedZone) {
      uiStore.showConfirmDialog(
        'Delete Zone',
        `Are you sure you want to delete "${selectedZone.name}"? This action cannot be undone.`,
        () => {
          unitStore.deleteZone(selectedUnitId, selectedZoneId);
          handleClose();
          toast.success('Zone deleted');
        }
      );
    }
  };

  if (!selectedZone || !selectedUnit) {
    return null;
  }

  const colors = getZoneColor(selectedZone.colorIndex);

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <SheetContent className="w-80 sm:w-96 p-0 flex flex-col">
        <SheetHeader className="p-4 pb-2">
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={handleBack}>
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div className="flex-1">
              <SheetTitle className="text-lg flex items-center gap-2">
                <div
                  className="w-6 h-6 rounded flex items-center justify-center"
                  style={{ backgroundColor: colors.fill }}
                >
                  <span style={{ color: colors.stroke }}>{zoneTypeIcons[selectedZone.type]}</span>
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
          <div className="p-4 space-y-6">
            {/* Basic Info */}
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="zone-name">Name</Label>
                <Input
                  id="zone-name"
                  value={selectedZone.name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="Zone name"
                />
              </div>

              {/* Color Selection */}
              <div className="space-y-2">
                <Label>Color</Label>
                <div className="flex flex-wrap gap-2">
                  {ZONE_COLORS.map((color, index) => (
                    <button
                      key={index}
                      className={`w-8 h-8 rounded-full border-2 transition-all ${
                        selectedZone.colorIndex === index
                          ? 'border-foreground scale-110'
                          : 'border-transparent hover:scale-105'
                      }`}
                      style={{ backgroundColor: color.stroke }}
                      onClick={() => handleColorChange(index)}
                      title={color.name}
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
                <div className="space-y-4 pl-6 border-l-2 border-muted">
                  {/* Start Time */}
                  <div className="space-y-2">
                    <Label htmlFor="start-time">Start Time</Label>
                    <Input
                      id="start-time"
                      type="time"
                      value={selectedZone.schedule.startTime}
                      onChange={(e) => handleStartTimeChange(e.target.value)}
                      className="w-32"
                    />
                  </div>

                  {/* Duration */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label>Duration</Label>
                      <span className="text-sm text-muted-foreground">
                        {selectedZone.schedule.duration} min
                      </span>
                    </div>
                    <Slider
                      value={[selectedZone.schedule.duration]}
                      onValueChange={handleDurationChange}
                      min={1}
                      max={60}
                      step={1}
                      className="py-2"
                    />
                  </div>

                  {/* Days of Week */}
                  <div className="space-y-2">
                    <Label>Days</Label>
                    <ToggleGroup
                      type="multiple"
                      value={selectedZone.schedule.daysOfWeek.map(d => d.toString())}
                      onValueChange={handleDaysChange}
                      className="justify-start flex-wrap"
                    >
                      {([0, 1, 2, 3, 4, 5, 6] as DayOfWeek[]).map((day) => (
                        <ToggleGroupItem
                          key={day}
                          value={day.toString()}
                          aria-label={dayLabels[day].full}
                          className="w-8 h-8 p-0 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
                        >
                          {dayLabels[day].short}
                        </ToggleGroupItem>
                      ))}
                    </ToggleGroup>
                    <p className="text-xs text-muted-foreground">
                      {selectedZone.schedule.daysOfWeek.length === 7
                        ? 'Every day'
                        : selectedZone.schedule.daysOfWeek.length === 0
                        ? 'No days selected'
                        : [...selectedZone.schedule.daysOfWeek]
                            .sort((a, b) => a - b)
                            .map(d => dayLabels[d].full)
                            .join(', ')}
                    </p>
                  </div>
                </div>
              )}

              {!selectedZone.schedule.enabled && (
                <p className="text-sm text-muted-foreground">
                  Enable the schedule to set watering times for this zone.
                </p>
              )}
            </div>

            <Separator />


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
            Delete Zone
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
});
