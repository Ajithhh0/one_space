"use client";

import { useState } from "react";
import { Plus, ShoppingCart } from "lucide-react";

import { Button } from "@/components/ui/button";
import { GroceryListCard } from "@/components/grocery/grocery-list-card";
import {
  GroceryListDialog,
  type GroceryListDialogList,
} from "@/components/grocery/grocery-list-dialog";
import type { GroceryItem } from "@/components/grocery/grocery-item-row";

type ListWithItems = GroceryListDialogList & { items: GroceryItem[] };

export function GroceryView({ lists: initialLists }: { lists: ListWithItems[] }) {
  const [lists, setLists] = useState(initialLists);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<GroceryListDialogList | null>(null);

  function handleSaved(saved: GroceryListDialogList) {
    setLists((prev) => {
      const exists = prev.some((l) => l.id === saved.id);
      if (exists) return prev.map((l) => (l.id === saved.id ? { ...l, ...saved } : l));
      return [...prev, { ...saved, items: [] }];
    });
  }

  function handleDeleted(id: string) {
    setLists((prev) => prev.filter((l) => l.id !== id));
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Grocery lists</h2>
          <p className="text-muted-foreground">Keep separate lists for separate shops.</p>
        </div>
        <Button
          onClick={() => {
            setEditing(null);
            setDialogOpen(true);
          }}
        >
          <Plus className="size-4" />
          New list
        </Button>
      </div>

      {lists.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border py-20 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
            <ShoppingCart className="size-6" />
          </span>
          <p className="text-sm text-muted-foreground">
            No grocery lists yet — create your first one.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {lists.map((list) => (
            <GroceryListCard
              key={list.id}
              list={list}
              items={list.items}
              onRename={(l) => {
                setEditing(l);
                setDialogOpen(true);
              }}
              onDeleted={handleDeleted}
            />
          ))}
        </div>
      )}

      <GroceryListDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        list={editing}
        onSaved={handleSaved}
      />
    </div>
  );
}
