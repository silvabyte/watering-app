import {
  ChevronDown,
  Droplets,
  HelpCircle,
  Home,
  Plus,
  Redo2,
  Settings,
  Undo2,
} from "lucide-react";
import { observer } from "mobx-react-lite";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Kbd } from "@/components/ui/kbd";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { getRootStore } from "@/stores";

export const Header = observer(function Header() {
  const { propertyStore, historyStore, uiStore } = getRootStore();

  const currentProperty = propertyStore.currentProperty;
  const properties = propertyStore.propertiesForCurrentOrg;

  const handleQuickSwitch = (id: string) => {
    propertyStore.setCurrentProperty(id);
  };

  const handleOpenSwitcher = () => {
    uiStore.openPanel("property-switcher");
  };

  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b bg-background/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      {/* Left: Logo and property name */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <Droplets className="h-6 w-6 text-primary" />
          <span className="hidden font-semibold text-lg sm:inline">
            watering.app
          </span>
        </div>

        {currentProperty && (
          <>
            <span className="hidden text-muted-foreground sm:inline">/</span>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button className="gap-1 px-2" variant="ghost">
                  <Home className="h-4 w-4 text-muted-foreground" />
                  <span className="max-w-32 truncate">
                    {currentProperty.name}
                  </span>
                  <ChevronDown className="h-4 w-4 text-muted-foreground" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-56">
                {properties.slice(0, 5).map((property) => (
                  <DropdownMenuItem
                    className={
                      property.id === currentProperty.id ? "bg-accent" : ""
                    }
                    key={property.id}
                    onClick={() => handleQuickSwitch(property.id)}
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
              disabled={!historyStore.canUndo}
              onClick={() => historyStore.undo()}
              size="icon"
              variant="ghost"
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
              disabled={!historyStore.canRedo}
              onClick={() => historyStore.redo()}
              size="icon"
              variant="ghost"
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
              onClick={() => uiStore.openPanel("keyboard-shortcuts")}
              size="icon"
              variant="ghost"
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
            <Button size="icon" variant="ghost">
              <Settings className="h-4 w-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Settings</TooltipContent>
        </Tooltip>
      </div>
    </header>
  );
});
