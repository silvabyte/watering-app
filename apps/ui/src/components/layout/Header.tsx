import { observer } from 'mobx-react-lite';
import { Droplets, Undo2, Redo2, Settings, ChevronDown, Home, Plus, HelpCircle } from 'lucide-react';
import { usePropertyStore, useHistoryStore, useUIStore } from '@/stores/StoreProvider';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Kbd } from '@/components/ui/kbd';

export const Header = observer(function Header() {
  const propertyStore = usePropertyStore();
  const historyStore = useHistoryStore();
  const uiStore = useUIStore();

  const currentProperty = propertyStore.currentProperty;
  const properties = propertyStore.propertiesForCurrentOrg;

  const handleQuickSwitch = (id: string) => {
    propertyStore.setCurrentProperty(id);
  };

  const handleOpenSwitcher = () => {
    uiStore.openPanel('property-switcher');
  };

  return (
    <header className="h-14 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 flex items-center justify-between px-4 shrink-0">
      {/* Left: Logo and property name */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <Droplets className="h-6 w-6 text-primary" />
          <span className="font-semibold text-lg hidden sm:inline">watering.app</span>
        </div>

        {currentProperty && (
          <>
            <span className="text-muted-foreground hidden sm:inline">/</span>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="gap-1 px-2">
                  <Home className="h-4 w-4 text-muted-foreground" />
                  <span className="max-w-32 truncate">{currentProperty.name}</span>
                  <ChevronDown className="h-4 w-4 text-muted-foreground" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-56">
                {properties.slice(0, 5).map((property) => (
                  <DropdownMenuItem
                    key={property.id}
                    onClick={() => handleQuickSwitch(property.id)}
                    className={property.id === currentProperty.id ? 'bg-accent' : ''}
                  >
                    <Home className="mr-2 h-4 w-4" />
                    <span className="truncate">{property.name}</span>
                  </DropdownMenuItem>
                ))}
                {properties.length > 5 && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={handleOpenSwitcher}>
                      View all {properties.length} properties...
                    </DropdownMenuItem>
                  </>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleOpenSwitcher}>
                  <Plus className="mr-2 h-4 w-4" />
                  New Property
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </>
        )}
      </div>

      {/* Right: Actions */}
      <div className="flex items-center gap-1">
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

        {/* Help / Keyboard Shortcuts */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => uiStore.openPanel('keyboard-shortcuts')}
            >
              <HelpCircle className="h-4 w-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            <div className="flex items-center gap-2">
              Keyboard Shortcuts <Kbd>?</Kbd>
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
