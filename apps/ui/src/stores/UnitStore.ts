import { makeAutoObservable } from "mobx";
import type { Point, Unit, Zone } from "@/types";
import { DEFAULT_COVERAGE_RADIUS } from "@/types";
import type { RootStore } from "./RootStore";

export class UnitStore {
  rootStore: RootStore;

  units: Map<string, Unit> = new Map();

  constructor(rootStore: RootStore) {
    this.rootStore = rootStore;
    makeAutoObservable(this, { rootStore: false });
  }

  get allUnits(): Unit[] {
    return Array.from(this.units.values());
  }

  get unitsForCurrentProperty(): Unit[] {
    const propertyId = this.rootStore.propertyStore.currentPropertyId;
    if (!propertyId) {
      return [];
    }
    return this.allUnits.filter((u) => u.propertyId === propertyId);
  }

  getUnit(id: string): Unit | undefined {
    return this.units.get(id);
  }

  createUnit(position: Point, name?: string): Unit {
    const propertyId = this.rootStore.propertyStore.currentPropertyId;
    if (!propertyId) {
      throw new Error("No property selected");
    }

    const existingCount = this.unitsForCurrentProperty.length;
    const now = new Date().toISOString();

    const unit: Unit = {
      id: crypto.randomUUID(),
      propertyId,
      name: name ?? `Unit ${existingCount + 1}`,
      position,
      status: "planned",
      coverageRadius: DEFAULT_COVERAGE_RADIUS,
      zones: [],
      createdAt: now,
      updatedAt: now,
    };

    this.units.set(unit.id, unit);
    this.rootStore.historyStore.snapshot();

    return unit;
  }

  updateUnit(
    id: string,
    updates: Partial<
      Pick<Unit, "name" | "position" | "coverageRadius" | "status">
    >
  ): void {
    const unit = this.units.get(id);
    if (unit) {
      Object.assign(unit, updates, { updatedAt: new Date().toISOString() });
      this.rootStore.historyStore.snapshot();
    }
  }

  updateUnitPosition(id: string, position: Point): void {
    const unit = this.units.get(id);
    if (unit) {
      unit.position = position;
      unit.updatedAt = new Date().toISOString();
      // Don't snapshot for drag operations (use snapshotOnDragEnd)
    }
  }

  deleteUnit(id: string): void {
    this.units.delete(id);
    this.rootStore.historyStore.snapshot();
  }

  deleteUnitsForProperty(propertyId: string): void {
    for (const [id, unit] of this.units) {
      if (unit.propertyId === propertyId) {
        this.units.delete(id);
      }
    }
  }

  // ============ Zone management ============

  /** Get next available color index for a unit's zones */
  getNextColorIndex(unitId: string): number {
    const unit = this.units.get(unitId);
    if (!unit) {
      return 0;
    }

    const usedColors = new Set(unit.zones.map((z) => z.colorIndex));
    // Find first unused color index (0-9)
    for (let i = 0; i < 10; i++) {
      if (!usedColors.has(i)) {
        return i;
      }
    }
    // If all colors used, cycle based on zone count
    return unit.zones.length % 10;
  }

  addZone(unitId: string, zone: Zone): void {
    const unit = this.units.get(unitId);
    if (unit) {
      unit.zones.push(zone);
      unit.updatedAt = new Date().toISOString();
      this.rootStore.historyStore.snapshot();
    }
  }

  updateZone(unitId: string, zoneId: string, updates: Partial<Zone>): void {
    const unit = this.units.get(unitId);
    if (unit) {
      const zone = unit.zones.find((z) => z.id === zoneId);
      if (zone) {
        Object.assign(zone, updates);
        unit.updatedAt = new Date().toISOString();
        this.rootStore.historyStore.snapshot();
      }
    }
  }

  deleteZone(unitId: string, zoneId: string): void {
    const unit = this.units.get(unitId);
    if (unit) {
      unit.zones = unit.zones.filter((z) => z.id !== zoneId);
      unit.updatedAt = new Date().toISOString();
      this.rootStore.historyStore.snapshot();
    }
  }

  toggleZoneEnabled(unitId: string, zoneId: string): void {
    const unit = this.units.get(unitId);
    if (unit) {
      const zone = unit.zones.find((z) => z.id === zoneId);
      if (zone) {
        zone.enabled = !zone.enabled;
        unit.updatedAt = new Date().toISOString();
        this.rootStore.historyStore.snapshot();
      }
    }
  }

  getZone(unitId: string, zoneId: string): Zone | undefined {
    const unit = this.units.get(unitId);
    return unit?.zones.find((z) => z.id === zoneId);
  }

  // Serialization for persistence
  toJSON(): object {
    return {
      units: Array.from(this.units.entries()),
    };
  }

  fromJSON(data: { units?: [string, Unit][] }): void {
    if (data.units) {
      // Migrate old data: ensure zones array exists (previously was 'patterns')
      const migratedUnits = data.units.map(([id, unit]) => {
        const oldZones =
          unit.zones ??
          (unit as unknown as { patterns?: Zone[] }).patterns ??
          [];

        // Migrate each zone to ensure it has colorIndex and schedule
        const migratedZones = oldZones.map((zone, index) => ({
          ...zone,
          colorIndex: zone.colorIndex ?? index,
          schedule: zone.schedule ?? {
            enabled: false,
            startTime: "06:00",
            duration: 10,
            daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
          },
        }));

        const migratedUnit = {
          ...unit,
          zones: migratedZones,
        };
        // Remove old patterns field if it exists
        (migratedUnit as unknown as { patterns?: Zone[] }).patterns = undefined;
        return [id, migratedUnit] as [string, Unit];
      });
      this.units = new Map(migratedUnits);
    }
  }
}
