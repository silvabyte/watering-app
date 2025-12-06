import { useCallback, useState, type ReactNode } from 'react';
import { observer } from 'mobx-react-lite';
import { Plus, Pentagon, CircleDot, Spline, Grid3X3, Magnet } from 'lucide-react';
import { useReactFlow } from '@xyflow/react';
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuCheckboxItem,
  ContextMenuShortcut,
  ContextMenuTrigger,
} from '@/components/ui/context-menu';
import { useCanvasStore, useUnitStore, useUIStore } from '@/stores/StoreProvider';

interface CanvasContextMenuProps {
  children: ReactNode;
}

export const CanvasContextMenu = observer(function CanvasContextMenu({
  children,
}: CanvasContextMenuProps) {
  const canvasStore = useCanvasStore();
  const unitStore = useUnitStore();
  const uiStore = useUIStore();
  const reactFlowInstance = useReactFlow();
  
  const [clickPosition, setClickPosition] = useState<{ x: number; y: number } | null>(null);

  const handleContextMenu = useCallback(
    (event: React.MouseEvent) => {
      // Store the click position for "Add Unit Here"
      const flowPosition = reactFlowInstance.screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });
      setClickPosition(flowPosition);
    },
    [reactFlowInstance]
  );

  const handleAddUnit = useCallback(() => {
    if (!clickPosition) return;

    const snappedPosition = canvasStore.snapToGrid
      ? canvasStore.snapPoint(clickPosition)
      : clickPosition;

    const unit = unitStore.createUnit(snappedPosition);
    canvasStore.selectUnit(unit.id);
    uiStore.openPanel('unit-config');
  }, [clickPosition, canvasStore, unitStore, uiStore]);

  const handleSelectTool = useCallback(
    (tool: 'draw-area' | 'add-spots' | 'draw-line') => {
      canvasStore.setTool(tool);
    },
    [canvasStore]
  );

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild onContextMenu={handleContextMenu}>
        {children}
      </ContextMenuTrigger>
      <ContextMenuContent className="w-56">
        <ContextMenuItem onClick={handleAddUnit}>
          <Plus className="mr-2 h-4 w-4" />
          Add Unit Here
          <ContextMenuShortcut>U</ContextMenuShortcut>
        </ContextMenuItem>
        
        <ContextMenuSeparator />
        
        <ContextMenuItem onClick={() => handleSelectTool('draw-area')}>
          <Pentagon className="mr-2 h-4 w-4" />
          Draw Area Pattern
          <ContextMenuShortcut>A</ContextMenuShortcut>
        </ContextMenuItem>
        
        <ContextMenuItem onClick={() => handleSelectTool('add-spots')}>
          <CircleDot className="mr-2 h-4 w-4" />
          Add Spot Pattern
          <ContextMenuShortcut>S</ContextMenuShortcut>
        </ContextMenuItem>
        
        <ContextMenuItem onClick={() => handleSelectTool('draw-line')}>
          <Spline className="mr-2 h-4 w-4" />
          Draw Line Pattern
          <ContextMenuShortcut>L</ContextMenuShortcut>
        </ContextMenuItem>
        
        <ContextMenuSeparator />
        
        <ContextMenuCheckboxItem
          checked={canvasStore.gridEnabled}
          onCheckedChange={() => canvasStore.toggleGrid()}
        >
          <Grid3X3 className="mr-2 h-4 w-4" />
          Show Grid
          <ContextMenuShortcut>G</ContextMenuShortcut>
        </ContextMenuCheckboxItem>
        
        <ContextMenuCheckboxItem
          checked={canvasStore.snapToGrid}
          onCheckedChange={() => canvasStore.toggleSnapToGrid()}
        >
          <Magnet className="mr-2 h-4 w-4" />
          Snap to Grid
          <ContextMenuShortcut>⇧G</ContextMenuShortcut>
        </ContextMenuCheckboxItem>
      </ContextMenuContent>
    </ContextMenu>
  );
});
