import { observer } from 'mobx-react-lite';
import { usePropertyStore, useUIStore, useUserStore } from '@/stores/StoreProvider';
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';
import { PropertyCanvas } from '@/components/canvas/PropertyCanvas';
import { Header } from './Header';
import { OnboardingDialog } from '@/components/onboarding/OnboardingDialog';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { KeyboardShortcutsDialog } from '@/components/shared/KeyboardShortcutsDialog';
import { UnitPanel } from '@/components/canvas/panels/UnitPanel';
import { ZonePanel } from '@/components/canvas/panels/ZonePanel';
import { PropertySwitcher } from '@/components/property/PropertySwitcher';

export const AppShell = observer(function AppShell() {
  const propertyStore = usePropertyStore();
  const uiStore = useUIStore();
  const userStore = useUserStore();

  // Register keyboard shortcuts
  useKeyboardShortcuts();

  const hasProperty = propertyStore.currentProperty !== null;
  const showOnboarding = !userStore.isOnboarded || uiStore.isPanelOpen('onboarding');

  return (
    <div className="h-screen w-screen flex flex-col bg-background overflow-hidden">
      <Header />
      
      <main className="flex-1 relative">
        {hasProperty ? (
          <PropertyCanvas />
        ) : (
          <EmptyState />
        )}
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
  const propertyStore = usePropertyStore();

  const handleCreateProperty = () => {
    propertyStore.createProperty('My Property');
  };

  return (
    <div className="flex items-center justify-center h-full">
      <div className="text-center space-y-4">
        <h2 className="text-2xl font-semibold text-foreground">No properties yet</h2>
        <p className="text-muted-foreground max-w-md">
          Create your first property to start planning your watering system.
        </p>
        <button
          onClick={handleCreateProperty}
          className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
        >
          Create Property
        </button>
      </div>
    </div>
  );
}
