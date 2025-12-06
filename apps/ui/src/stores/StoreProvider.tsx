import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { RootStore, getRootStore } from './RootStore';

const StoreContext = createContext<RootStore | null>(null);

interface StoreProviderProps {
  children: ReactNode;
}

export function StoreProvider({ children }: StoreProviderProps) {
  const [store] = useState(() => getRootStore());
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    store.init().then(() => {
      setIsReady(true);
    });
  }, [store]);

  if (!isReady) {
    // Could show a loading spinner here
    return null;
  }

  return (
    <StoreContext.Provider value={store}>
      {children}
    </StoreContext.Provider>
  );
}

export function useRootStore(): RootStore {
  const store = useContext(StoreContext);
  if (!store) {
    throw new Error('useRootStore must be used within a StoreProvider');
  }
  return store;
}

export function useUserStore() {
  return useRootStore().userStore;
}

export function useOrganizationStore() {
  return useRootStore().organizationStore;
}

export function usePropertyStore() {
  return useRootStore().propertyStore;
}

export function useUnitStore() {
  return useRootStore().unitStore;
}

export function useCanvasStore() {
  return useRootStore().canvasStore;
}

export function useUIStore() {
  return useRootStore().uiStore;
}

export function useHistoryStore() {
  return useRootStore().historyStore;
}
