"use client";

import { useTransition } from "react";
import { motion } from "framer-motion";
import { X } from "lucide-react";

import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import { deleteGroceryItem, toggleGroceryItem } from "@/actions/grocery";

export type GroceryItem = {
  id: string;
  name: string;
  quantity: string | null;
  checked: boolean;
};

export function GroceryItemRow({
  item,
  onToggled,
  onDeleted,
}: {
  item: GroceryItem;
  onToggled: (id: string, checked: boolean) => void;
  onDeleted: (id: string) => void;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <motion.div
      layout
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      exit={{ opacity: 0, height: 0 }}
      className="group flex items-center gap-2.5 py-1"
    >
      <Checkbox
        checked={item.checked}
        disabled={pending}
        onCheckedChange={(checked) =>
          startTransition(async () => {
            await toggleGroceryItem(item.id, checked === true);
            onToggled(item.id, checked === true);
          })
        }
        aria-label="Toggle item"
      />
      <span
        className={cn(
          "min-w-0 flex-1 truncate text-sm",
          item.checked && "text-muted-foreground line-through",
        )}
      >
        {item.name}
      </span>
      {item.quantity && (
        <span className="shrink-0 text-xs text-muted-foreground">{item.quantity}</span>
      )}
      <button
        type="button"
        aria-label="Delete item"
        onClick={() =>
          startTransition(async () => {
            await deleteGroceryItem(item.id);
            onDeleted(item.id);
          })
        }
        className="shrink-0 text-muted-foreground opacity-0 transition-opacity hover:text-destructive group-hover:opacity-100 group-focus-within:opacity-100"
      >
        <X className="size-3.5" />
      </button>
    </motion.div>
  );
}
