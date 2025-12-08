import { observer } from "mobx-react-lite";
import { PropertyCanvas } from "@/components/canvas/PropertyCanvas";
import { UnitPanel } from "@/components/canvas/panels/UnitPanel";
import { ZonePanel } from "@/components/canvas/panels/ZonePanel";
import { OnboardingDialog } from "@/components/onboarding/OnboardingDialog";
import { PropertySwitcher } from "@/components/property/PropertySwitcher";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { KeyboardShortcutsDialog } from "@/components/shared/KeyboardShortcutsDialog";
import { useKeyboardShortcuts } from "@/hooks/useKeyboardShortcuts";
import { getRootStore } from "@/stores";
import { Header } from "./Header";

export const AppShell = observer(function AppShell() {
  const { propertyStore, uiStore, userStore } = getRootStore();

  // Register keyboard shortcuts
  useKeyboardShortcuts();

  const hasProperty = propertyStore.currentProperty !== null;
  const showOnboarding =
    !userStore.isOnboarded || uiStore.isPanelOpen("onboarding");

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-background">
      <Header />

      <main className="relative flex-1">
        {hasProperty ? <PropertyCanvas /> : <EmptyState />}
      </main>

      {/* Panels */}
      <UnitPanel />
      <ZonePanel />
      <PropertySwitcher />

      {/* Modals */}
      {showOnboarding && <OnboardingDialog />}
      <ConfirmDialog />
      <KeyboardShortcutsDialog />
    </div>
  );
});

function EmptyState() {
  const { propertyStore } = getRootStore();

  const handleCreateProperty = () => {
    propertyStore.createProperty("My Property");
  };

  return (
    <div className="flex h-full items-center justify-center">
      <div className="space-y-4 text-center">
        <h2 className="font-semibold text-2xl text-foreground">
          No properties yet
        </h2>
        <p className="max-w-md text-muted-foreground">
          Create your first property to start planning your watering system.
        </p>
        <button
          className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 font-medium text-primary-foreground text-sm transition-colors hover:bg-primary/90"
          onClick={handleCreateProperty}
          type="button"
        >
          Create Property
        </button>
      </div>
    </div>
  );
}
