import {
  Check,
  Home,
  MoreHorizontal,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { getRootStore } from "@/stores";
import type { Property } from "@/types";

export const PropertySwitcher = observer(function PropertySwitcher() {
  const { propertyStore, uiStore } = getRootStore();

  const isOpen = uiStore.isPanelOpen("property-switcher");
  const properties = propertyStore.propertiesForCurrentOrg;
  const currentProperty = propertyStore.currentProperty;

  const [isCreating, setIsCreating] = useState(false);
  const [newPropertyName, setNewPropertyName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");

  const handleClose = () => {
    uiStore.closePanel("property-switcher");
    setIsCreating(false);
    setEditingId(null);
  };

  const handleSelectProperty = (id: string) => {
    propertyStore.setCurrentProperty(id);
    handleClose();
  };

  const handleCreateProperty = () => {
    if (!newPropertyName.trim()) {
      return;
    }

    propertyStore.createProperty(newPropertyName.trim());
    setNewPropertyName("");
    setIsCreating(false);
    toast.success("Property created");
  };

  const handleStartEdit = (property: Property) => {
    setEditingId(property.id);
    setEditingName(property.name);
  };

  const handleSaveEdit = () => {
    if (!(editingId && editingName.trim())) {
      return;
    }

    propertyStore.updateProperty(editingId, { name: editingName.trim() });
    setEditingId(null);
    setEditingName("");
    toast.success("Property renamed");
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditingName("");
  };

  const handleDeleteProperty = (property: Property) => {
    uiStore.showConfirmDialog(
      "Delete Property",
      `Are you sure you want to delete "${property.name}"? This will also delete all units in this property. This action cannot be undone.`,
      () => {
        propertyStore.deleteProperty(property.id);
        toast.success("Property deleted");
      }
    );
  };

  return (
    <Sheet onOpenChange={(open) => !open && handleClose()} open={isOpen}>
      <SheetContent className="flex w-80 flex-col p-0 sm:w-96" side="left">
        <SheetHeader className="p-4 pb-2">
          <SheetTitle className="text-lg">Properties</SheetTitle>
          <SheetDescription>
            Switch between properties or create a new one.
          </SheetDescription>
        </SheetHeader>

        <ScrollArea className="flex-1">
          <div className="space-y-2 p-4">
            {properties.map((property) => (
              <PropertyItem
                editingName={editingName}
                isEditing={property.id === editingId}
                isSelected={property.id === currentProperty?.id}
                key={property.id}
                onCancelEdit={handleCancelEdit}
                onDelete={() => handleDeleteProperty(property)}
                onEditingNameChange={setEditingName}
                onSaveEdit={handleSaveEdit}
                onSelect={() => handleSelectProperty(property.id)}
                onStartEdit={() => handleStartEdit(property)}
                property={property}
              />
            ))}

            {properties.length === 0 && !isCreating && (
              <div className="py-8 text-center text-muted-foreground text-sm">
                No properties yet. Create your first one!
              </div>
            )}

            {/* Create new property form */}
            {isCreating ? (
              <div className="flex items-center gap-2 rounded-lg border p-2">
                <Input
                  autoFocus
                  className="h-8"
                  onChange={(e) => setNewPropertyName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      handleCreateProperty();
                    }
                    if (e.key === "Escape") {
                      setIsCreating(false);
                    }
                  }}
                  placeholder="Property name"
                  value={newPropertyName}
                />
                <Button
                  className="h-8 w-8 shrink-0"
                  disabled={!newPropertyName.trim()}
                  onClick={handleCreateProperty}
                  size="icon"
                  variant="ghost"
                >
                  <Check className="h-4 w-4" />
                </Button>
                <Button
                  className="h-8 w-8 shrink-0"
                  onClick={() => {
                    setIsCreating(false);
                    setNewPropertyName("");
                  }}
                  size="icon"
                  variant="ghost"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              <Button
                className="w-full justify-start"
                onClick={() => setIsCreating(true)}
                variant="outline"
              >
                <Plus className="mr-2 h-4 w-4" />
                New Property
              </Button>
            )}
          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
});

type PropertyItemProps = {
  property: Property;
  isSelected: boolean;
  isEditing: boolean;
  editingName: string;
  onSelect: () => void;
  onStartEdit: () => void;
  onSaveEdit: () => void;
  onCancelEdit: () => void;
  onEditingNameChange: (name: string) => void;
  onDelete: () => void;
};

function PropertyItem({
  property,
  isSelected,
  isEditing,
  editingName,
  onSelect,
  onStartEdit,
  onSaveEdit,
  onCancelEdit,
  onEditingNameChange,
  onDelete,
}: PropertyItemProps) {
  if (isEditing) {
    return (
      <div className="flex items-center gap-2 rounded-lg border p-2">
        <Home className="h-4 w-4 shrink-0 text-muted-foreground" />
        <Input
          autoFocus
          className="h-8"
          onChange={(e) => onEditingNameChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              onSaveEdit();
            }
            if (e.key === "Escape") {
              onCancelEdit();
            }
          }}
          value={editingName}
        />
        <Button
          className="h-8 w-8 shrink-0"
          disabled={!editingName.trim()}
          onClick={onSaveEdit}
          size="icon"
          variant="ghost"
        >
          <Check className="h-4 w-4" />
        </Button>
        <Button
          className="h-8 w-8 shrink-0"
          onClick={onCancelEdit}
          size="icon"
          variant="ghost"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>
    );
  }

  return (
    <div
      className={`flex cursor-pointer items-center gap-2 rounded-lg p-2 transition-colors ${isSelected ? "border border-primary/20 bg-primary/10" : "border border-transparent hover:bg-muted"}
      `}
      onClick={onSelect}
    >
      <Home
        className={`h-4 w-4 shrink-0 ${isSelected ? "text-primary" : "text-muted-foreground"}`}
      />
      <span
        className={`flex-1 truncate text-sm ${isSelected ? "font-medium" : ""}`}
      >
        {property.name}
      </span>
      <DropdownMenu>
        <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
          <Button className="h-8 w-8 shrink-0" size="icon" variant="ghost">
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem
            onClick={(e) => {
              e.stopPropagation();
              onStartEdit();
            }}
          >
            <Pencil className="mr-2 h-4 w-4" />
            Rename
          </DropdownMenuItem>
          <DropdownMenuItem
            className="text-destructive focus:text-destructive"
            onClick={(e) => {
              e.stopPropagation();
              onDelete();
            }}
          >
            <Trash2 className="mr-2 h-4 w-4" />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
