import { observer } from 'mobx-react-lite';
import {
  MousePointer2,
  Plus,
  Pentagon,
  CircleDot,
  Spline,
  Ruler,
  Grid3X3,
  Magnet,
} from 'lucide-react';
import { useCanvasStore } from '@/stores/StoreProvider';
import { Toggle } from '@/components/ui/toggle';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { Kbd } from '@/components/ui/kbd';
import { Separator } from '@/components/ui/separator';
import type { CanvasTool } from '@/types';

interface ToolConfig {
  id: CanvasTool;
  label: string;
  shortcut: string;
  icon: React.ReactNode;
  requiresUnit?: boolean;
}

// Core tools always visible
const coreTools: ToolConfig[] = [
  { id: 'select', label: 'Select', shortcut: 'V', icon: <MousePointer2 className="h-4 w-4" /> },
  { id: 'add-unit', label: 'Add Unit', shortcut: 'U', icon: <Plus className="h-4 w-4" /> },
  { id: 'measure', label: 'Measure', shortcut: 'M', icon: <Ruler className="h-4 w-4" /> },
];

// Zone tools - only shown when a unit is selected
const zoneTools: ToolConfig[] = [
  { id: 'draw-area', label: 'Area Zone', shortcut: 'A', icon: <Pentagon className="h-4 w-4" />, requiresUnit: true },
  { id: 'add-spots', label: 'Spot Zone', shortcut: 'S', icon: <CircleDot className="h-4 w-4" />, requiresUnit: true },
  { id: 'draw-line', label: 'Line Zone', shortcut: 'L', icon: <Spline className="h-4 w-4" />, requiresUnit: true },
];

export const ToolPalette = observer(function ToolPalette() {
  const canvasStore = useCanvasStore();
  const hasSelectedUnit = canvasStore.selectedUnitId !== null;
  
  const allTools = [...coreTools, ...(hasSelectedUnit ? zoneTools : [])];
  const currentTool = allTools.find(t => t.id === canvasStore.selectedTool);

  return (
    <div className="absolute left-4 top-1/2 -translate-y-1/2 z-10 flex flex-col gap-2 p-2 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border rounded-lg shadow-lg">
      {/* Current tool indicator */}
      <div className="text-xs font-medium text-center text-muted-foreground px-1 pb-1 border-b">
        {currentTool?.label ?? 'Select'}
      </div>

      {/* Core tools */}
      <ToggleGroup
        type="single"
        value={canvasStore.selectedTool}
        onValueChange={(value) => {
          if (value) canvasStore.setTool(value as CanvasTool);
        }}
        className="flex flex-col gap-1"
      >
        {coreTools.map((tool) => (
          <Tooltip key={tool.id}>
            <TooltipTrigger asChild>
              <ToggleGroupItem
                value={tool.id}
                aria-label={tool.label}
                className={`w-9 h-9 p-0 ${
                  canvasStore.selectedTool === tool.id
                    ? 'bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground'
                    : ''
                }`}
              >
                {tool.icon}
              </ToggleGroupItem>
            </TooltipTrigger>
            <TooltipContent side="right" className="flex items-center gap-2">
              {tool.label}
              <Kbd>{tool.shortcut}</Kbd>
            </TooltipContent>
          </Tooltip>
        ))}
      </ToggleGroup>

      {/* Zone tools - only when unit selected */}
      {hasSelectedUnit && (
        <>
          <Separator />
          <div className="text-[10px] text-center text-muted-foreground px-1">
            Zone Tools
          </div>
          <ToggleGroup
            type="single"
            value={canvasStore.selectedTool}
            onValueChange={(value) => {
              if (value) canvasStore.setTool(value as CanvasTool);
            }}
            className="flex flex-col gap-1"
          >
            {zoneTools.map((tool) => (
              <Tooltip key={tool.id}>
                <TooltipTrigger asChild>
                  <ToggleGroupItem
                    value={tool.id}
                    aria-label={tool.label}
                    className={`w-9 h-9 p-0 ${
                      canvasStore.selectedTool === tool.id
                        ? 'bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground'
                        : ''
                    }`}
                  >
                    {tool.icon}
                  </ToggleGroupItem>
                </TooltipTrigger>
                <TooltipContent side="right" className="flex items-center gap-2">
                  {tool.label}
                  <Kbd>{tool.shortcut}</Kbd>
                </TooltipContent>
              </Tooltip>
            ))}
          </ToggleGroup>
        </>
      )}

      <Separator />

      {/* Canvas options */}
      <div className="flex flex-col gap-1">
        <Tooltip>
          <TooltipTrigger asChild>
            <Toggle
              pressed={canvasStore.gridEnabled}
              onPressedChange={() => canvasStore.toggleGrid()}
              aria-label="Toggle grid"
              className="w-9 h-9 p-0"
            >
              <Grid3X3 className="h-4 w-4" />
            </Toggle>
          </TooltipTrigger>
          <TooltipContent side="right" className="flex items-center gap-2">
            Toggle Grid
            <Kbd>G</Kbd>
          </TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <Toggle
              pressed={canvasStore.snapToGrid}
              onPressedChange={() => canvasStore.toggleSnapToGrid()}
              aria-label="Toggle snap to grid"
              className="w-9 h-9 p-0"
            >
              <Magnet className="h-4 w-4" />
            </Toggle>
          </TooltipTrigger>
          <TooltipContent side="right" className="flex items-center gap-2">
            Snap to Grid
            <Kbd>⇧G</Kbd>
          </TooltipContent>
        </Tooltip>
      </div>
    </div>
  );
});
