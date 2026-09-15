"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Pencil, Trash2 } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ConfirmDeleteDialog } from "@/components/shared/confirm-delete-dialog";
import { deleteExpense } from "@/actions/expenses";
import type { ExpenseDialogExpense } from "@/components/expenses/expense-dialog";

export function ExpenseRow({
  expense,
  onEdit,
}: {
  expense: ExpenseDialogExpense;
  onEdit: (expense: ExpenseDialogExpense) => void;
}) {
  const [confirmOpen, setConfirmOpen] = useState(false);

  return (
    <motion.div
      layout
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="glass group flex items-center gap-3 rounded-xl px-4 py-3"
    >
      <div className="flex size-10 shrink-0 flex-col items-center justify-center rounded-lg bg-muted text-xs font-medium text-muted-foreground">
        <span>{format(expense.date, "MMM")}</span>
        <span className="text-sm text-foreground">{format(expense.date, "d")}</span>
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <Badge variant="secondary">{expense.category}</Badge>
        </div>
        {expense.note && (
          <p className="mt-1 truncate text-sm text-muted-foreground">{expense.note}</p>
        )}
      </div>

      <div className="text-right font-semibold">
        {expense.currency} {expense.amount.toFixed(2)}
      </div>

      <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
        <Button variant="ghost" size="icon-sm" onClick={() => onEdit(expense)} aria-label="Edit">
          <Pencil className="size-3.5" />
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={() => setConfirmOpen(true)}
          aria-label="Delete"
        >
          <Trash2 className="size-3.5" />
        </Button>
      </div>

      <ConfirmDeleteDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Delete this expense?"
        onConfirm={async () => {
          await deleteExpense(expense.id);
          toast.success("Expense deleted");
        }}
      />
    </motion.div>
  );
}
