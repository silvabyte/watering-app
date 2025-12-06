import { observer } from 'mobx-react-lite';
import { Droplets, Undo2, Redo2, Settings } from 'lucide-react';
import { usePropertyStore, useHistoryStore, useUIStore } from '@/stores/StoreProvider';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { Kbd } from '@/components/ui/kbd';

export const Header = observer(function Header() {
  const propertyStore = usePropertyStore();
  const historyStore = useHistoryStore();
  const uiStore = useUIStore();

  const currentProperty = propertyStore.currentProperty;

  return (
    <header className="h-14 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 flex items-center justify-between px-4 shrink-0">
      {/* Left: Logo and property name */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <Droplets className="h-6 w-6 text-primary" />
          <span className="font-semibold text-lg">watering.app</span>
        </div>

        {currentProperty && (
          <>
            <span className="text-muted-foreground">/</span>
            <button
              onClick={() => uiStore.togglePanel('property-switcher')}
              className="text-sm font-medium hover:text-primary transition-colors"
            >
              {currentProperty.name}
            </button>
          </>
        )}
      </div>

      {/* Right: Actions */}
      <div className="flex items-center gap-2">
        {/* Undo */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => historyStore.undo()}
              disabled={!historyStore.canUndo}
            >
              <Undo2 className="h-4 w-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            <div className="flex items-center gap-2">
              Undo <Kbd>⌘Z</Kbd>
            </div>
          </TooltipContent>
        </Tooltip>

        {/* Redo */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => historyStore.redo()}
              disabled={!historyStore.canRedo}
            >
              <Redo2 className="h-4 w-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            <div className="flex items-center gap-2">
              Redo <Kbd>⌘⇧Z</Kbd>
            </div>
          </TooltipContent>
        </Tooltip>

        {/* Settings placeholder */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="icon">
              <Settings className="h-4 w-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Settings</TooltipContent>
        </Tooltip>
      </div>
    </header>
  );
});
