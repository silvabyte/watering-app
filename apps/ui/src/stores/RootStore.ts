import { makeAutoObservable, reaction } from 'mobx';
import { UserStore } from './UserStore';
import { OrganizationStore } from './OrganizationStore';
import { PropertyStore } from './PropertyStore';
import { UnitStore } from './UnitStore';
import { CanvasStore } from './CanvasStore';
import { UIStore } from './UIStore';
import { HistoryStore } from './HistoryStore';

const STORAGE_KEY = 'watering-app-state';
const PERSIST_DEBOUNCE_MS = 1000;

export class RootStore {
  userStore: UserStore;
  organizationStore: OrganizationStore;
  propertyStore: PropertyStore;
  unitStore: UnitStore;
  canvasStore: CanvasStore;
  uiStore: UIStore;
  historyStore: HistoryStore;

  private persistTimeout: ReturnType<typeof setTimeout> | null = null;
  private isHydrated = false;

  constructor() {
    this.userStore = new UserStore(this);
    this.organizationStore = new OrganizationStore(this);
    this.propertyStore = new PropertyStore(this);
    this.unitStore = new UnitStore(this);
    this.canvasStore = new CanvasStore(this);
    this.uiStore = new UIStore(this);
    this.historyStore = new HistoryStore(this);

    makeAutoObservable(this, {
      userStore: false,
      organizationStore: false,
      propertyStore: false,
      unitStore: false,
      canvasStore: false,
      uiStore: false,
      historyStore: false,
    });
  }

  get isReady(): boolean {
    return this.isHydrated;
  }

  /**
   * Initialize the store - call this once on app startup
   */
  async init(): Promise<void> {
    this.hydrate();
    this.setupPersistence();
    this.initializeDefaults();
    this.isHydrated = true;
  }

  /**
   * Load state from localStorage
   */
  private hydrate(): void {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const data = JSON.parse(stored);
        
        this.userStore.fromJSON(data.user ?? {});
        this.organizationStore.fromJSON(data.organization ?? {});
        this.propertyStore.fromJSON(data.property ?? {});
        this.unitStore.fromJSON(data.unit ?? {});
        this.canvasStore.fromJSON(data.canvas ?? {});
      }
    } catch (error) {
      console.error('Failed to hydrate state from localStorage:', error);
    }
  }

  /**
   * Set up automatic persistence on state changes
   */
  private setupPersistence(): void {
    // React to changes in persistable stores
    reaction(
      () => this.toJSON(),
      () => this.debouncedPersist(),
      { fireImmediately: false }
    );
  }

  private debouncedPersist(): void {
    if (this.persistTimeout) {
      clearTimeout(this.persistTimeout);
    }
    this.persistTimeout = setTimeout(() => {
      this.persist();
    }, PERSIST_DEBOUNCE_MS);
  }

  /**
   * Save state to localStorage
   */
  persist(): void {
    try {
      const data = this.toJSON();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (error) {
      console.error('Failed to persist state to localStorage:', error);
    }
  }

  /**
   * Initialize default data if needed (first run)
   */
  private initializeDefaults(): void {
    // Initialize anonymous user if none exists
    this.userStore.initAnonymousUser();

    // Initialize default organization
    if (this.userStore.user) {
      this.organizationStore.initDefaultOrganization(this.userStore.user.id);
    }

    // Show onboarding if not completed
    if (!this.userStore.isOnboarded) {
      this.uiStore.openPanel('onboarding');
    }
  }

  /**
   * Clear all data (for testing/reset)
   */
  clearAll(): void {
    localStorage.removeItem(STORAGE_KEY);
    window.location.reload();
  }

  /**
   * Serialize all stores for persistence
   */
  toJSON(): object {
    return {
      user: this.userStore.toJSON(),
      organization: this.organizationStore.toJSON(),
      property: this.propertyStore.toJSON(),
      unit: this.unitStore.toJSON(),
      canvas: this.canvasStore.toJSON(),
    };
  }
}

// Singleton instance
let rootStore: RootStore | null = null;

export function getRootStore(): RootStore {
  if (!rootStore) {
    rootStore = new RootStore();
  }
  return rootStore;
}
