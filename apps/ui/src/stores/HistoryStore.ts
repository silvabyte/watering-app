import { makeAutoObservable, toJS } from "mobx";
import type { Property } from "@/types/property";
import type { Unit } from "@/types/unit";
import type { RootStore } from "./RootStore";

type Snapshot = {
  timestamp: number;
  data: {
    properties: [string, unknown][];
    units: [string, unknown][];
  };
};

const MAX_HISTORY_SIZE = 50;

export class HistoryStore {
  rootStore: RootStore;

  undoStack: Snapshot[] = [];
  redoStack: Snapshot[] = [];

  private isRestoring = false;

  constructor(rootStore: RootStore) {
    this.rootStore = rootStore;
    makeAutoObservable(this, { rootStore: false });
  }

  get canUndo(): boolean {
    return this.undoStack.length > 0;
  }

  get canRedo(): boolean {
    return this.redoStack.length > 0;
  }

  snapshot(): void {
    // Don't capture snapshots while restoring
    if (this.isRestoring) {
      return;
    }

    const snapshot: Snapshot = {
      timestamp: Date.now(),
      data: {
        properties: toJS(
          Array.from(this.rootStore.propertyStore.properties.entries())
        ),
        units: toJS(Array.from(this.rootStore.unitStore.units.entries())),
      },
    };

    this.undoStack.push(snapshot);

    // Clear redo stack on new action
    this.redoStack = [];

    // Limit history size
    if (this.undoStack.length > MAX_HISTORY_SIZE) {
      this.undoStack.shift();
    }
  }

  undo(): void {
    if (!this.canUndo) {
      return;
    }

    // Save current state to redo stack
    const currentSnapshot: Snapshot = {
      timestamp: Date.now(),
      data: {
        properties: toJS(
          Array.from(this.rootStore.propertyStore.properties.entries())
        ),
        units: toJS(Array.from(this.rootStore.unitStore.units.entries())),
      },
    };
    this.redoStack.push(currentSnapshot);

    // Restore previous state
    const previousSnapshot = this.undoStack.pop();
    if (previousSnapshot) {
      this.restore(previousSnapshot);
    }
  }

  redo(): void {
    if (!this.canRedo) {
      return;
    }

    // Save current state to undo stack
    const currentSnapshot: Snapshot = {
      timestamp: Date.now(),
      data: {
        properties: toJS(
          Array.from(this.rootStore.propertyStore.properties.entries())
        ),
        units: toJS(Array.from(this.rootStore.unitStore.units.entries())),
      },
    };
    this.undoStack.push(currentSnapshot);

    // Restore redo state
    const redoSnapshot = this.redoStack.pop();
    if (redoSnapshot) {
      this.restore(redoSnapshot);
    }
  }

  private restore(snapshot: Snapshot): void {
    this.isRestoring = true;

    try {
      // Restore properties
      this.rootStore.propertyStore.properties = new Map(
        snapshot.data.properties as [string, Property][]
      );

      // Restore units
      this.rootStore.unitStore.units = new Map(
        snapshot.data.units as [string, Unit][]
      );
    } finally {
      this.isRestoring = false;
    }
  }

  clear(): void {
    this.undoStack = [];
    this.redoStack = [];
  }

  // No persistence - history is session-only
  toJSON(): object {
    return {};
  }

  fromJSON(_data: object): void {
    // No-op
  }
}
