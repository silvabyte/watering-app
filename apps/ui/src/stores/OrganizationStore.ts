import { makeAutoObservable } from "mobx";
import type { Organization } from "@/types";
import type { RootStore } from "./RootStore";

export class OrganizationStore {
  rootStore: RootStore;

  organizations: Map<string, Organization> = new Map();
  currentOrganizationId: string | null = null;

  constructor(rootStore: RootStore) {
    this.rootStore = rootStore;
    makeAutoObservable(this, { rootStore: false });
  }

  get currentOrganization(): Organization | null {
    if (!this.currentOrganizationId) {
      return null;
    }
    return this.organizations.get(this.currentOrganizationId) ?? null;
  }

  get allOrganizations(): Organization[] {
    return Array.from(this.organizations.values());
  }

  initDefaultOrganization(userId: string): void {
    if (this.organizations.size === 0) {
      const org: Organization = {
        id: crypto.randomUUID(),
        name: "My Organization",
        members: [
          { userId, role: "owner", joinedAt: new Date().toISOString() },
        ],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      this.organizations.set(org.id, org);
      this.currentOrganizationId = org.id;
    }
  }

  setCurrentOrganization(id: string): void {
    if (this.organizations.has(id)) {
      this.currentOrganizationId = id;
    }
  }

  // Serialization for persistence
  toJSON(): object {
    return {
      organizations: Array.from(this.organizations.entries()),
      currentOrganizationId: this.currentOrganizationId,
    };
  }

  fromJSON(data: {
    organizations?: [string, Organization][];
    currentOrganizationId?: string;
  }): void {
    if (data.organizations) {
      this.organizations = new Map(data.organizations);
    }
    if (data.currentOrganizationId) {
      this.currentOrganizationId = data.currentOrganizationId;
    }
  }
}
