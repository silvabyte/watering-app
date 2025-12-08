import { useEffect } from "react";
import { getRootStore } from "@/stores";
import type { RootStore } from "@/stores/RootStore";
import type { CanvasTool } from "@/types";

/** Tool shortcuts mapping: key -> tool */
const TOOL_SHORTCUTS: Record<string, CanvasTool> = {
  v: "select",
  u: "add-unit",
  a: "draw-area",
  s: "add-spots",
  l: "draw-line",
  m: "measure",
};

type KeyContext = {
  key: string;
  isMeta: boolean;
  isShift: boolean;
};

type ShortcutHandler = (stores: RootStore) => void;

type ShortcutConfig = {
  match: (ctx: KeyContext) => boolean;
  handler: ShortcutHandler;
};

function handleUndo(stores: RootStore): void {
  stores.historyStore.undo();
}

function handleRedo(stores: RootStore): void {
  stores.historyStore.redo();
}

function handleToolShortcut(stores: RootStore, tool: CanvasTool): void {
  stores.canvasStore.setTool(tool);
}

function handleGridToggle(stores: RootStore): void {
  stores.canvasStore.toggleGrid();
}

function handleSnapToggle(stores: RootStore): void {
  stores.canvasStore.toggleSnapToGrid();
}

function handleEscape(stores: RootStore): void {
  stores.canvasStore.cancelDrawing();
  stores.canvasStore.selectUnit(null);
  stores.canvasStore.setTool("select");
  stores.uiStore.closePanel("unit-config");
}

function handleHelp(stores: RootStore): void {
  stores.uiStore.togglePanel("keyboard-shortcuts");
}

function handleDelete(stores: RootStore): void {
  const { canvasStore, unitStore, uiStore } = stores;
  const selectedUnitId = canvasStore.selectedUnitId;
  if (!selectedUnitId) {
    return;
  }

  const unit = unitStore.getUnit(selectedUnitId);
  if (!unit) {
    return;
  }

  uiStore.showConfirmDialog(
    "Delete Unit",
    `Are you sure you want to delete "${unit.name}"?`,
    () => {
      unitStore.deleteUnit(selectedUnitId);
      canvasStore.selectUnit(null);
      uiStore.closePanel("unit-config");
    }
  );
}

/** Shortcuts that require meta key (Cmd/Ctrl) */
const META_SHORTCUTS: ShortcutConfig[] = [
  {
    match: (ctx) => ctx.key === "z" && !ctx.isShift,
    handler: handleUndo,
  },
  {
    match: (ctx) => ctx.key === "z" && ctx.isShift,
    handler: handleRedo,
  },
];

/** Shortcuts that work without meta key */
const STANDARD_SHORTCUTS: ShortcutConfig[] = [
  {
    match: (ctx) => ctx.key === "g" && !ctx.isShift,
    handler: handleGridToggle,
  },
  {
    match: (ctx) => ctx.key === "g" && ctx.isShift,
    handler: handleSnapToggle,
  },
  {
    match: (ctx) => ctx.key === "Escape",
    handler: handleEscape,
  },
  {
    match: (ctx) => ctx.key === "?" || (ctx.isShift && ctx.key === "/"),
    handler: handleHelp,
  },
  {
    match: (ctx) => ctx.key === "Delete" || ctx.key === "Backspace",
    handler: handleDelete,
  },
];

function isInputElement(target: EventTarget | null): boolean {
  if (!(target && target instanceof HTMLElement)) {
    return false;
  }
  return (
    target.tagName === "INPUT" ||
    target.tagName === "TEXTAREA" ||
    target.isContentEditable
  );
}

function findMatchingShortcut(
  shortcuts: ShortcutConfig[],
  ctx: KeyContext
): ShortcutConfig | undefined {
  return shortcuts.find((shortcut) => shortcut.match(ctx));
}

function tryToolShortcut(ctx: KeyContext, stores: RootStore): boolean {
  const tool = TOOL_SHORTCUTS[ctx.key.toLowerCase()];
  if (!tool) {
    return false;
  }
  handleToolShortcut(stores, tool);
  return true;
}

function createKeyContext(event: KeyboardEvent): KeyContext {
  return {
    key: event.key,
    isMeta: event.metaKey || event.ctrlKey,
    isShift: event.shiftKey,
  };
}

function processMetaShortcuts(
  event: KeyboardEvent,
  ctx: KeyContext,
  stores: RootStore
): boolean {
  const match = findMatchingShortcut(META_SHORTCUTS, ctx);
  if (match) {
    event.preventDefault();
    match.handler(stores);
  }
  return true; // Always consume meta key events
}

function processStandardShortcuts(
  event: KeyboardEvent,
  ctx: KeyContext,
  stores: RootStore
): void {
  if (tryToolShortcut(ctx, stores)) {
    event.preventDefault();
    return;
  }

  const match = findMatchingShortcut(STANDARD_SHORTCUTS, ctx);
  if (match) {
    event.preventDefault();
    match.handler(stores);
  }
}

function createKeyDownHandler(stores: RootStore) {
  return (event: KeyboardEvent) => {
    if (isInputElement(event.target)) {
      return;
    }

    const ctx = createKeyContext(event);

    if (ctx.isMeta) {
      processMetaShortcuts(event, ctx, stores);
      return;
    }

    processStandardShortcuts(event, ctx, stores);
  };
}

export function useKeyboardShortcuts() {
  const stores = getRootStore();

  useEffect(() => {
    const handleKeyDown = createKeyDownHandler(stores);

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [stores]);
}
