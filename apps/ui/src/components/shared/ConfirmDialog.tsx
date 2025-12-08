import { observer } from "mobx-react-lite";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { getRootStore } from "@/stores";

export const ConfirmDialog = observer(function ConfirmDialog() {
  const { uiStore } = getRootStore();
  const { open, title, description } = uiStore.confirmDialog;

  return (
    <AlertDialog
      onOpenChange={(open) => !open && uiStore.closeConfirmDialog()}
      open={open}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={() => uiStore.confirmAndClose()}>
            Continue
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
});
