import { observer } from 'mobx-react-lite';
import { useUIStore } from '@/stores/StoreProvider';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Kbd } from '@/components/ui/kbd';
import { Separator } from '@/components/ui/separator';

interface ShortcutItem {
  keys: string[];
  description: string;
}

interface ShortcutGroup {
  title: string;
  shortcuts: ShortcutItem[];
}

const shortcutGroups: ShortcutGroup[] = [
  {
    title: 'Tools',
    shortcuts: [
      { keys: ['V'], description: 'Select tool' },
      { keys: ['U'], description: 'Add unit' },
      { keys: ['A'], description: 'Draw area pattern' },
      { keys: ['S'], description: 'Add spot targets' },
      { keys: ['L'], description: 'Draw line pattern' },
      { keys: ['M'], description: 'Measure distance' },
    ],
  },
  {
    title: 'Canvas',
    shortcuts: [
      { keys: ['G'], description: 'Toggle grid' },
      { keys: ['Shift', 'G'], description: 'Toggle snap to grid' },
      { keys: ['Esc'], description: 'Cancel / Deselect' },
    ],
  },
  {
    title: 'Edit',
    shortcuts: [
      { keys: ['Cmd', 'Z'], description: 'Undo' },
      { keys: ['Cmd', 'Shift', 'Z'], description: 'Redo' },
      { keys: ['Delete'], description: 'Delete selected unit' },
    ],
  },
  {
    title: 'Help',
    shortcuts: [
      { keys: ['?'], description: 'Show this help' },
    ],
  },
];

export const KeyboardShortcutsDialog = observer(function KeyboardShortcutsDialog() {
  const uiStore = useUIStore();
  const isOpen = uiStore.isPanelOpen('keyboard-shortcuts');

  const handleClose = () => {
    uiStore.closePanel('keyboard-shortcuts');
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Keyboard Shortcuts</DialogTitle>
          <DialogDescription>
            Quick reference for all available keyboard shortcuts.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4 max-h-[60vh] overflow-y-auto">
          {shortcutGroups.map((group, groupIndex) => (
            <div key={group.title}>
              {groupIndex > 0 && <Separator className="mb-4" />}
              <h3 className="text-sm font-semibold text-foreground mb-3">
                {group.title}
              </h3>
              <div className="space-y-2">
                {group.shortcuts.map((shortcut) => (
                  <div
                    key={shortcut.description}
                    className="flex items-center justify-between py-1"
                  >
                    <span className="text-sm text-muted-foreground">
                      {shortcut.description}
                    </span>
                    <div className="flex items-center gap-1">
                      {shortcut.keys.map((key, index) => (
                        <span key={key} className="flex items-center gap-1">
                          {index > 0 && (
                            <span className="text-xs text-muted-foreground">+</span>
                          )}
                          <Kbd>{key}</Kbd>
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
});
