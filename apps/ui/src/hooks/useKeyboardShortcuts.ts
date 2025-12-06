import { useEffect } from 'react';
import { useCanvasStore, useHistoryStore, useUIStore, useUnitStore } from '@/stores/StoreProvider';
import type { CanvasTool } from '@/types';

export function useKeyboardShortcuts() {
  const canvasStore = useCanvasStore();
  const historyStore = useHistoryStore();
  const uiStore = useUIStore();
  const unitStore = useUnitStore();

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // Don't trigger shortcuts when typing in inputs
      const target = event.target as HTMLElement;
      if (
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable
      ) {
        return;
      }

      const isMeta = event.metaKey || event.ctrlKey;
      const isShift = event.shiftKey;

      // Undo: Cmd/Ctrl + Z
      if (isMeta && !isShift && event.key === 'z') {
        event.preventDefault();
        historyStore.undo();
        return;
      }

      // Redo: Cmd/Ctrl + Shift + Z
      if (isMeta && isShift && event.key === 'z') {
        event.preventDefault();
        historyStore.redo();
        return;
      }

      // Tool shortcuts (only when no modifier keys except Shift for some)
      if (!isMeta) {
        const toolShortcuts: Record<string, CanvasTool> = {
          v: 'select',
          u: 'add-unit',
          a: 'draw-area',
          s: 'add-spots',
          l: 'draw-line',
          m: 'measure',
        };

        const key = event.key.toLowerCase();
        
        if (toolShortcuts[key]) {
          event.preventDefault();
          canvasStore.setTool(toolShortcuts[key]);
          return;
        }

        // Grid toggle: G
        if (key === 'g' && !isShift) {
          event.preventDefault();
          canvasStore.toggleGrid();
          return;
        }

        // Snap to grid toggle: Shift + G
        if (key === 'g' && isShift) {
          event.preventDefault();
          canvasStore.toggleSnapToGrid();
          return;
        }

        // Escape: Cancel drawing or deselect
        if (event.key === 'Escape') {
          event.preventDefault();
          canvasStore.cancelDrawing();
          canvasStore.selectUnit(null);
          canvasStore.setTool('select');
          uiStore.closePanel('unit-config');
          return;
        }

        // Help: ? (Shift + /)
        if (event.key === '?' || (isShift && event.key === '/')) {
          event.preventDefault();
          uiStore.togglePanel('keyboard-shortcuts');
          return;
        }

        // Delete/Backspace: Delete selected unit
        if (event.key === 'Delete' || event.key === 'Backspace') {
          const selectedUnitId = canvasStore.selectedUnitId;
          if (selectedUnitId) {
            const unit = unitStore.getUnit(selectedUnitId);
            if (unit) {
              event.preventDefault();
              uiStore.showConfirmDialog(
                'Delete Unit',
                `Are you sure you want to delete "${unit.name}"?`,
                () => {
                  unitStore.deleteUnit(selectedUnitId);
                  canvasStore.selectUnit(null);
                  uiStore.closePanel('unit-config');
                }
              );
            }
          }
          return;
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [canvasStore, historyStore, uiStore, unitStore]);
}
