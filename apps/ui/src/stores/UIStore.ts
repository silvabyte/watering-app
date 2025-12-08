import { makeAutoObservable } from "mobx";
import type { RootStore } from "./RootStore";

export type PanelType =
  | "property-switcher"
  | "unit-config"
  | "zone-config"
  | "onboarding"
  | "keyboard-shortcuts";

export class UIStore {
  rootStore: RootStore;

  openPanels: Set<PanelType> = new Set();
  confirmDialog: {
    open: boolean;
    title: string;
    description: string;
    onConfirm: () => void;
  } = {
    open: false,
    title: "",
    description: "",
    onConfirm: () => {
      // placeholder
    },
  };

  constructor(rootStore: RootStore) {
    this.rootStore = rootStore;
    makeAutoObservable(this, { rootStore: false });
  }

  isPanelOpen(panel: PanelType): boolean {
    return this.openPanels.has(panel);
  }

  openPanel(panel: PanelType): void {
    this.openPanels.add(panel);
  }

  closePanel(panel: PanelType): void {
    this.openPanels.delete(panel);
  }

  togglePanel(panel: PanelType): void {
    if (this.isPanelOpen(panel)) {
      this.closePanel(panel);
    } else {
      this.openPanel(panel);
    }
  }

  closeAllPanels(): void {
    this.openPanels.clear();
  }

  // Confirm dialog
  showConfirmDialog(
    title: string,
    description: string,
    onConfirm: () => void
  ): void {
    this.confirmDialog = {
      open: true,
      title,
      description,
      onConfirm,
    };
  }

  closeConfirmDialog(): void {
    this.confirmDialog = {
      open: false,
      title: "",
      description: "",
      onConfirm: () => {
        // placeholder
      },
    };
  }

  confirmAndClose(): void {
    this.confirmDialog.onConfirm();
    this.closeConfirmDialog();
  }

  // No persistence needed - UI state is ephemeral
  toJSON(): object {
    return {};
  }

  fromJSON(_data: object): void {
    // No-op
  }
}
