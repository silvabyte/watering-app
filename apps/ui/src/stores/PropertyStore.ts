import { makeAutoObservable } from "mobx";
import type { CanvasState, Property } from "@/types";
import { DEFAULT_CANVAS_STATE } from "@/types";
import type { RootStore } from "./RootStore";

export class PropertyStore {
  rootStore: RootStore;

  properties: Map<string, Property> = new Map();
  currentPropertyId: string | null = null;

  constructor(rootStore: RootStore) {
    this.rootStore = rootStore;
    makeAutoObservable(this, { rootStore: false });
  }

  get currentProperty(): Property | null {
    if (!this.currentPropertyId) {
      return null;
    }
    return this.properties.get(this.currentPropertyId) ?? null;
  }

  get allProperties(): Property[] {
    return Array.from(this.properties.values());
  }

  get propertiesForCurrentOrg(): Property[] {
    const orgId = this.rootStore.organizationStore.currentOrganizationId;
    if (!orgId) {
      return [];
    }
    return this.allProperties.filter((p) => p.organizationId === orgId);
  }

  createProperty(name: string): Property {
    const orgId = this.rootStore.organizationStore.currentOrganizationId;
    if (!orgId) {
      throw new Error("No organization selected");
    }

    const now = new Date().toISOString();
    const property: Property = {
      id: crypto.randomUUID(),
      organizationId: orgId,
      name,
      canvasState: { ...DEFAULT_CANVAS_STATE },
      createdAt: now,
      updatedAt: now,
    };

    this.properties.set(property.id, property);
    this.currentPropertyId = property.id;
    this.rootStore.historyStore.snapshot();

    return property;
  }

  updateProperty(id: string, updates: Partial<Pick<Property, "name">>): void {
    const property = this.properties.get(id);
    if (property) {
      Object.assign(property, updates, { updatedAt: new Date().toISOString() });
      this.rootStore.historyStore.snapshot();
    }
  }

  updateCanvasState(id: string, canvasState: Partial<CanvasState>): void {
    const property = this.properties.get(id);
    if (property) {
      Object.assign(property.canvasState, canvasState);
      property.updatedAt = new Date().toISOString();
      // Don't snapshot for viewport changes (too frequent)
    }
  }

  deleteProperty(id: string): void {
    this.properties.delete(id);

    // Also delete all units for this property
    this.rootStore.unitStore.deleteUnitsForProperty(id);

    // Select another property if we deleted the current one
    if (this.currentPropertyId === id) {
      const remaining = this.propertiesForCurrentOrg;
      this.currentPropertyId =
        remaining.length > 0 ? (remaining[0]?.id ?? null) : null;
    }

    this.rootStore.historyStore.snapshot();
  }

  setCurrentProperty(id: string): void {
    if (this.properties.has(id)) {
      this.currentPropertyId = id;
    }
  }

  // Serialization for persistence
  toJSON(): object {
    return {
      properties: Array.from(this.properties.entries()),
      currentPropertyId: this.currentPropertyId,
    };
  }

  fromJSON(data: {
    properties?: [string, Property][];
    currentPropertyId?: string;
  }): void {
    if (data.properties) {
      this.properties = new Map(data.properties);
    }
    if (data.currentPropertyId) {
      this.currentPropertyId = data.currentPropertyId;
    }
  }
}
