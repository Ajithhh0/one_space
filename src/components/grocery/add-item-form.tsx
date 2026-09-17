"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { addGroceryItem } from "@/actions/grocery";
import type { GroceryItem } from "@/components/grocery/grocery-item-row";

export function AddItemForm({
  listId,
  onAdded,
}: {
  listId: string;
  onAdded: (item: GroceryItem) => void;
}) {
  const [name, setName] = useState("");
  const [quantity, setQuantity] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed || pending) return;

    setPending(true);
    try {
      const item = await addGroceryItem(listId, { name: trimmed, quantity: quantity.trim() || null });
      onAdded(item);
      setName("");
      setQuantity("");
    } catch {
      toast.error("Couldn't add that item. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex items-center gap-2 pt-2">
      <Input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Add an item…"
        className="h-8 flex-1"
        disabled={pending}
      />
      <Input
        value={quantity}
        onChange={(e) => setQuantity(e.target.value)}
        placeholder="Qty"
        className="h-8 w-16"
        disabled={pending}
      />
      <Button type="submit" size="icon-sm" disabled={!name.trim() || pending} aria-label="Add item">
        <Plus className="size-4" />
      </Button>
    </form>
  );
}
