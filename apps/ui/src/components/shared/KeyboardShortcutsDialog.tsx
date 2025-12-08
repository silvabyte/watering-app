import { observer } from "mobx-react-lite";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Kbd } from "@/components/ui/kbd";
import { Separator } from "@/components/ui/separator";
import { getRootStore } from "@/stores";

type ShortcutItem = {
  keys: string[];
  description: string;
};

type ShortcutGroup = {
  title: string;
  shortcuts: ShortcutItem[];
};

const shortcutGroups: ShortcutGroup[] = [
  {
    title: "Tools",
    shortcuts: [
      { keys: ["V"], description: "Select tool" },
      { keys: ["U"], description: "Add unit" },
      { keys: ["A"], description: "Draw area pattern" },
      { keys: ["S"], description: "Add spot targets" },
      { keys: ["L"], description: "Draw line pattern" },
      { keys: ["M"], description: "Measure distance" },
    ],
  },
  {
    title: "Canvas",
    shortcuts: [
      { keys: ["G"], description: "Toggle grid" },
      { keys: ["Shift", "G"], description: "Toggle snap to grid" },
      { keys: ["Esc"], description: "Cancel / Deselect" },
    ],
  },
  {
    title: "Edit",
    shortcuts: [
      { keys: ["Cmd", "Z"], description: "Undo" },
      { keys: ["Cmd", "Shift", "Z"], description: "Redo" },
      { keys: ["Delete"], description: "Delete selected unit" },
    ],
  },
  {
    title: "Help",
    shortcuts: [{ keys: ["?"], description: "Show this help" }],
  },
];

export const KeyboardShortcutsDialog = observer(
  function KeyboardShortcutsDialog() {
    const { uiStore } = getRootStore();
    const isOpen = uiStore.isPanelOpen("keyboard-shortcuts");

    const handleClose = () => {
      uiStore.closePanel("keyboard-shortcuts");
    };

    return (
      <Dialog onOpenChange={(open) => !open && handleClose()} open={isOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Keyboard Shortcuts</DialogTitle>
            <DialogDescription>
              Quick reference for all available keyboard shortcuts.
            </DialogDescription>
          </DialogHeader>

          <div className="max-h-[60vh] space-y-6 overflow-y-auto py-4">
            {shortcutGroups.map((group, groupIndex) => (
              <div key={group.title}>
                {groupIndex > 0 && <Separator className="mb-4" />}
                <h3 className="mb-3 font-semibold text-foreground text-sm">
                  {group.title}
                </h3>
                <div className="space-y-2">
                  {group.shortcuts.map((shortcut) => (
                    <div
                      className="flex items-center justify-between py-1"
                      key={shortcut.description}
                    >
                      <span className="text-muted-foreground text-sm">
                        {shortcut.description}
                      </span>
                      <div className="flex items-center gap-1">
                        {shortcut.keys.map((key, index) => (
                          <span className="flex items-center gap-1" key={key}>
                            {index > 0 && (
                              <span className="text-muted-foreground text-xs">
                                +
                              </span>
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
  }
);
