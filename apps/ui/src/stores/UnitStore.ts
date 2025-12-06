import { makeAutoObservable } from 'mobx';
import type { Unit, Point, WateringPattern } from '@/types';
import { DEFAULT_COVERAGE_RADIUS } from '@/types';
import type { RootStore } from './RootStore';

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
    if (!propertyId) return [];
    return this.allUnits.filter(u => u.propertyId === propertyId);
  }

  getUnit(id: string): Unit | undefined {
    return this.units.get(id);
  }

  createUnit(position: Point, name?: string): Unit {
    const propertyId = this.rootStore.propertyStore.currentPropertyId;
    if (!propertyId) {
      throw new Error('No property selected');
    }

    const existingCount = this.unitsForCurrentProperty.length;
    const now = new Date().toISOString();
    
    const unit: Unit = {
      id: crypto.randomUUID(),
      propertyId,
      name: name ?? `Unit ${existingCount + 1}`,
      position,
      status: 'planned',
      coverageRadius: DEFAULT_COVERAGE_RADIUS,
      patterns: [],
      createdAt: now,
      updatedAt: now,
    };

    this.units.set(unit.id, unit);
    this.rootStore.historyStore.snapshot();
    
    return unit;
  }

  updateUnit(id: string, updates: Partial<Pick<Unit, 'name' | 'position' | 'coverageRadius' | 'status'>>): void {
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

  // Pattern management
  addPattern(unitId: string, pattern: WateringPattern): void {
    const unit = this.units.get(unitId);
    if (unit) {
      unit.patterns.push(pattern);
      unit.updatedAt = new Date().toISOString();
      this.rootStore.historyStore.snapshot();
    }
  }

  updatePattern(unitId: string, patternId: string, updates: Partial<WateringPattern>): void {
    const unit = this.units.get(unitId);
    if (unit) {
      const pattern = unit.patterns.find(p => p.id === patternId);
      if (pattern) {
        Object.assign(pattern, updates);
        unit.updatedAt = new Date().toISOString();
        this.rootStore.historyStore.snapshot();
      }
    }
  }

  deletePattern(unitId: string, patternId: string): void {
    const unit = this.units.get(unitId);
    if (unit) {
      unit.patterns = unit.patterns.filter(p => p.id !== patternId);
      unit.updatedAt = new Date().toISOString();
      this.rootStore.historyStore.snapshot();
    }
  }

  togglePatternEnabled(unitId: string, patternId: string): void {
    const unit = this.units.get(unitId);
    if (unit) {
      const pattern = unit.patterns.find(p => p.id === patternId);
      if (pattern) {
        pattern.enabled = !pattern.enabled;
        unit.updatedAt = new Date().toISOString();
        this.rootStore.historyStore.snapshot();
      }
    }
  }

  // Serialization for persistence
  toJSON(): object {
    return {
      units: Array.from(this.units.entries()),
    };
  }

  fromJSON(data: { units?: [string, Unit][] }): void {
    if (data.units) {
      this.units = new Map(data.units);
    }
  }
}
