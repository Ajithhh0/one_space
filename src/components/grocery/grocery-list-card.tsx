"use client";

import { useMemo, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { Pencil, Trash2, X } from "lucide-react";
import { toast } from "sonner";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ConfirmDeleteDialog } from "@/components/shared/confirm-delete-dialog";
import { GroceryItemRow, type GroceryItem } from "@/components/grocery/grocery-item-row";
import { AddItemForm } from "@/components/grocery/add-item-form";
import { clearCheckedItems, deleteGroceryList } from "@/actions/grocery";
import type { GroceryListDialogList } from "@/components/grocery/grocery-list-dialog";

export function GroceryListCard({
  list,
  items: initialItems,
  onRename,
  onDeleted,
}: {
  list: GroceryListDialogList;
  items: GroceryItem[];
  onRename: (list: GroceryListDialogList) => void;
  onDeleted: (id: string) => void;
}) {
  const [items, setItems] = useState(initialItems);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const sorted = useMemo(
    () => [...items].sort((a, b) => Number(a.checked) - Number(b.checked)),
    [items],
  );
  const checkedCount = items.filter((i) => i.checked).length;

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
        <CardTitle className="text-base">{list.name}</CardTitle>
        <div className="flex items-center gap-1">
          {checkedCount > 0 && (
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Clear ${checkedCount} checked item${checkedCount === 1 ? "" : "s"}`}
              title="Clear checked items"
              onClick={async () => {
                await clearCheckedItems(list.id);
                toast.success("Checked items cleared");
                setItems((prev) => prev.filter((i) => !i.checked));
              }}
            >
              <X className="size-4" />
            </Button>
          )}
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Rename list"
            title="Rename list"
            onClick={() => onRename(list)}
          >
            <Pencil className="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Delete list"
            title="Delete list"
            className="text-destructive hover:text-destructive"
            onClick={() => setConfirmOpen(true)}
          >
            <Trash2 className="size-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {sorted.length === 0 ? (
          <p className="py-2 text-sm text-muted-foreground">No items yet.</p>
        ) : (
          <div className="divide-y divide-border/60">
            <AnimatePresence initial={false} mode="popLayout">
              {sorted.map((item) => (
                <GroceryItemRow
                  key={item.id}
                  item={item}
                  onToggled={(id, checked) =>
                    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, checked } : i)))
                  }
                  onDeleted={(id) => setItems((prev) => prev.filter((i) => i.id !== id))}
                />
              ))}
            </AnimatePresence>
          </div>
        )}
        <AddItemForm
          listId={list.id}
          onAdded={(item) => setItems((prev) => [...prev, item])}
        />
      </CardContent>

      <ConfirmDeleteDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={`Delete "${list.name}"?`}
        description="This list and all its items will be permanently removed."
        onConfirm={async () => {
          await deleteGroceryList(list.id);
          toast.success("List deleted");
          onDeleted(list.id);
        }}
      />
    </Card>
  );
}
