import { observer } from 'mobx-react-lite';
import { Trash2, Link, Pentagon, CircleDot, Spline } from 'lucide-react';
import { toast } from 'sonner';
import type { CanvasTool } from '@/types';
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
import { UNIT_STATUS_COLORS, PATTERN_COLORS, type UnitStatus, type WateringPattern } from '@/types';

const statusLabels: Record<UnitStatus, string> = {
  planned: 'Planned',
  active: 'Active',
  offline: 'Offline',
  error: 'Error',
};

const patternIcons: Record<WateringPattern['type'], React.ReactNode> = {
  area: <Pentagon className="h-4 w-4" />,
  spot: <CircleDot className="h-4 w-4" />,
  line: <Spline className="h-4 w-4" />,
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
        `Are you sure you want to delete "${selectedUnit.name}"? This action cannot be undone.`,
        () => {
          unitStore.deleteUnit(selectedUnit.id);
          canvasStore.selectUnit(null);
          uiStore.closePanel('unit-config');
          toast.success('Unit deleted');
        }
      );
    }
  };

  const handleTogglePattern = (patternId: string) => {
    if (selectedUnit) {
      unitStore.togglePatternEnabled(selectedUnit.id, patternId);
    }
  };

  const handleDeletePattern = (patternId: string) => {
    if (selectedUnit) {
      const pattern = selectedUnit.patterns.find(p => p.id === patternId);
      uiStore.showConfirmDialog(
        'Delete Pattern',
        `Are you sure you want to delete "${pattern?.name ?? 'this pattern'}"?`,
        () => {
          unitStore.deletePattern(selectedUnit.id, patternId);
          toast.success('Pattern deleted');
        }
      );
    }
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
            Configure this watering unit's settings and patterns.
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

            {/* Patterns */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label>Watering Patterns</Label>
                <span className="text-xs text-muted-foreground">
                  {selectedUnit.patterns.length} pattern{selectedUnit.patterns.length !== 1 ? 's' : ''}
                </span>
              </div>

              {/* Add Pattern Buttons */}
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

              {selectedUnit.patterns.length === 0 ? (
                <div className="text-sm text-muted-foreground py-4 text-center border rounded-lg border-dashed">
                  No patterns yet. Click a button above to start drawing.
                </div>
              ) : (
                <div className="space-y-2">
                  {selectedUnit.patterns.map((pattern) => (
                    <PatternItem
                      key={pattern.id}
                      pattern={pattern}
                      onToggle={() => handleTogglePattern(pattern.id)}
                      onDelete={() => handleDeletePattern(pattern.id)}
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

interface PatternItemProps {
  pattern: WateringPattern;
  onToggle: () => void;
  onDelete: () => void;
}

function PatternItem({ pattern, onToggle, onDelete }: PatternItemProps) {
  const colors = PATTERN_COLORS[pattern.type];

  return (
    <div className="flex items-center justify-between p-2 border rounded-lg">
      <div className="flex items-center gap-2">
        <div
          className="w-6 h-6 rounded flex items-center justify-center"
          style={{ backgroundColor: colors.fill }}
        >
          <span style={{ color: colors.stroke }}>{patternIcons[pattern.type]}</span>
        </div>
        <div>
          <p className="text-sm font-medium">{pattern.name}</p>
          <p className="text-xs text-muted-foreground capitalize">{pattern.type}</p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <Switch
          checked={pattern.enabled}
          onCheckedChange={onToggle}
          aria-label="Toggle pattern"
        />
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 text-muted-foreground hover:text-destructive"
          onClick={onDelete}
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
