"use client";

import { useMemo, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { MoreHorizontal, Pencil, Trash2, X } from "lucide-react";
import { toast } from "sonner";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { ConfirmDeleteDialog } from "@/components/shared/confirm-delete-dialog";
import { GroceryItemRow, type GroceryItem } from "@/components/grocery/grocery-item-row";
import { AddItemForm } from "@/components/grocery/add-item-form";
import { clearCheckedItems, deleteGroceryList } from "@/actions/grocery";
import type { GroceryListDialogList } from "@/components/grocery/grocery-list-dialog";

export function GroceryListCard({
  list,
  items,
  onRename,
}: {
  list: GroceryListDialogList;
  items: GroceryItem[];
  onRename: (list: GroceryListDialogList) => void;
}) {
  const [confirmOpen, setConfirmOpen] = useState(false);

  const sorted = useMemo(
    () => [...items].sort((a, b) => Number(a.checked) - Number(b.checked)),
    [items],
  );
  const checkedCount = items.filter((i) => i.checked).length;

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <CardTitle className="text-base">{list.name}</CardTitle>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={<Button variant="ghost" size="icon-sm" aria-label="List options" />}
          >
            <MoreHorizontal className="size-4" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => onRename(list)}>
              <Pencil className="size-4" />
              Rename
            </DropdownMenuItem>
            <DropdownMenuItem
              disabled={checkedCount === 0}
              onClick={async () => {
                await clearCheckedItems(list.id);
                toast.success("Checked items cleared");
              }}
            >
              <X className="size-4" />
              Clear checked ({checkedCount})
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onClick={() => setConfirmOpen(true)}>
              <Trash2 className="size-4" />
              Delete list
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </CardHeader>
      <CardContent>
        {sorted.length === 0 ? (
          <p className="py-2 text-sm text-muted-foreground">No items yet.</p>
        ) : (
          <div className="divide-y divide-border/60">
            <AnimatePresence initial={false} mode="popLayout">
              {sorted.map((item) => (
                <GroceryItemRow key={item.id} item={item} />
              ))}
            </AnimatePresence>
          </div>
        )}
        <AddItemForm listId={list.id} />
      </CardContent>

      <ConfirmDeleteDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={`Delete "${list.name}"?`}
        description="This list and all its items will be permanently removed."
        onConfirm={async () => {
          await deleteGroceryList(list.id);
          toast.success("List deleted");
        }}
      />
    </Card>
  );
}
