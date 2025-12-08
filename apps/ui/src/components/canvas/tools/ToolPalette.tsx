import {
  CircleDot,
  Grid3X3,
  Magnet,
  MousePointer2,
  Pentagon,
  Plus,
  Ruler,
  Spline,
} from "lucide-react";
import { observer } from "mobx-react-lite";
import { Kbd } from "@/components/ui/kbd";
import { Separator } from "@/components/ui/separator";
import { Toggle } from "@/components/ui/toggle";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { getRootStore } from "@/stores";
import type { CanvasTool } from "@/types";

type ToolConfig = {
  id: CanvasTool;
  label: string;
  shortcut: string;
  icon: React.ReactNode;
  requiresUnit?: boolean;
};

// Core tools always visible
const coreTools: ToolConfig[] = [
  {
    id: "select",
    label: "Select",
    shortcut: "V",
    icon: <MousePointer2 className="h-4 w-4" />,
  },
  {
    id: "add-unit",
    label: "Add Unit",
    shortcut: "U",
    icon: <Plus className="h-4 w-4" />,
  },
  {
    id: "measure",
    label: "Measure",
    shortcut: "M",
    icon: <Ruler className="h-4 w-4" />,
  },
];

// Zone tools - only shown when a unit is selected
const zoneTools: ToolConfig[] = [
  {
    id: "draw-area",
    label: "Area Zone",
    shortcut: "A",
    icon: <Pentagon className="h-4 w-4" />,
    requiresUnit: true,
  },
  {
    id: "add-spots",
    label: "Spot Zone",
    shortcut: "S",
    icon: <CircleDot className="h-4 w-4" />,
    requiresUnit: true,
  },
  {
    id: "draw-line",
    label: "Line Zone",
    shortcut: "L",
    icon: <Spline className="h-4 w-4" />,
    requiresUnit: true,
  },
];

export const ToolPalette = observer(function ToolPalette() {
  const { canvasStore } = getRootStore();
  const hasSelectedUnit = canvasStore.selectedUnitId !== null;

  const allTools = [...coreTools, ...(hasSelectedUnit ? zoneTools : [])];
  const currentTool = allTools.find((t) => t.id === canvasStore.selectedTool);

  return (
    <div className="-translate-y-1/2 absolute top-1/2 left-4 z-10 flex flex-col gap-2 rounded-lg border bg-background/95 p-2 shadow-lg backdrop-blur supports-[backdrop-filter]:bg-background/60">
      {/* Current tool indicator */}
      <div className="border-b px-1 pb-1 text-center font-medium text-muted-foreground text-xs">
        {currentTool?.label ?? "Select"}
      </div>

      {/* Core tools */}
      <ToggleGroup
        className="flex flex-col gap-1"
        onValueChange={(value) => {
          if (value) {
            canvasStore.setTool(value as CanvasTool);
          }
        }}
        type="single"
        value={canvasStore.selectedTool}
      >
        {coreTools.map((tool) => (
          <Tooltip key={tool.id}>
            <TooltipTrigger asChild>
              <ToggleGroupItem
                aria-label={tool.label}
                className={`h-9 w-9 p-0 ${
                  canvasStore.selectedTool === tool.id
                    ? "bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground"
                    : ""
                }`}
                value={tool.id}
              >
                {tool.icon}
              </ToggleGroupItem>
            </TooltipTrigger>
            <TooltipContent className="flex items-center gap-2" side="right">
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
          <div className="px-1 text-center text-[10px] text-muted-foreground">
            Zone Tools
          </div>
          <ToggleGroup
            className="flex flex-col gap-1"
            onValueChange={(value) => {
              if (value) {
                canvasStore.setTool(value as CanvasTool);
              }
            }}
            type="single"
            value={canvasStore.selectedTool}
          >
            {zoneTools.map((tool) => (
              <Tooltip key={tool.id}>
                <TooltipTrigger asChild>
                  <ToggleGroupItem
                    aria-label={tool.label}
                    className={`h-9 w-9 p-0 ${
                      canvasStore.selectedTool === tool.id
                        ? "bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground"
                        : ""
                    }`}
                    value={tool.id}
                  >
                    {tool.icon}
                  </ToggleGroupItem>
                </TooltipTrigger>
                <TooltipContent
                  className="flex items-center gap-2"
                  side="right"
                >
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
              aria-label="Toggle grid"
              className="h-9 w-9 p-0"
              onPressedChange={() => canvasStore.toggleGrid()}
              pressed={canvasStore.gridEnabled}
            >
              <Grid3X3 className="h-4 w-4" />
            </Toggle>
          </TooltipTrigger>
          <TooltipContent className="flex items-center gap-2" side="right">
            Toggle Grid
            <Kbd>G</Kbd>
          </TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <Toggle
              aria-label="Toggle snap to grid"
              className="h-9 w-9 p-0"
              onPressedChange={() => canvasStore.toggleSnapToGrid()}
              pressed={canvasStore.snapToGrid}
            >
              <Magnet className="h-4 w-4" />
            </Toggle>
          </TooltipTrigger>
          <TooltipContent className="flex items-center gap-2" side="right">
            Snap to Grid
            <Kbd>⇧G</Kbd>
          </TooltipContent>
        </Tooltip>
      </div>
    </div>
  );
});
