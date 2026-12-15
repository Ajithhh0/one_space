"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Pencil, Trash2 } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ConfirmDeleteDialog } from "@/components/shared/confirm-delete-dialog";
import { PaymentMethodIcon } from "@/components/expenses/payment-method-icon";
import { deleteExpense, type BalanceSync } from "@/actions/expenses";
import type { ExpenseDialogExpense } from "@/components/expenses/expense-dialog";
import { paymentSourceLabels } from "@/lib/validations/expense";
import { cn } from "@/lib/utils";

function paymentLabel(expense: ExpenseDialogExpense) {
  if (expense.paymentSource === "BANK_ACCOUNT") {
    return expense.bankAccount?.name ?? paymentSourceLabels.BANK_ACCOUNT;
  }
  if (expense.paymentSource === "CREDIT_CARD") {
    return expense.creditCard?.name ?? paymentSourceLabels.CREDIT_CARD;
  }
  return paymentSourceLabels.CASH;
}

export function ExpenseRow({
  expense,
  onEdit,
  onDeleted,
  onBalanceSync,
}: {
  expense: ExpenseDialogExpense;
  onEdit: (expense: ExpenseDialogExpense) => void;
  onDeleted: (id: string) => void;
  onBalanceSync: (sync: BalanceSync) => void;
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

      <span
        className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground"
        title={paymentLabel(expense)}
      >
        <PaymentMethodIcon method={expense.paymentSource} className="size-4" />
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <Badge variant="secondary">{expense.category?.name ?? "Uncategorized"}</Badge>
          {expense.type === "INCOME" && (
            <Badge className="border-transparent bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              Income
            </Badge>
          )}
        </div>
        <p className="mt-1 truncate text-sm text-muted-foreground">
          {format(expense.date, "h:mm a")}
          {expense.note && ` · ${expense.note}`}
        </p>
      </div>

      <div
        className={cn(
          "text-right font-semibold",
          expense.type === "INCOME" && "text-emerald-600 dark:text-emerald-400",
        )}
      >
        {expense.type === "INCOME" ? "+" : "-"}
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
        title={expense.type === "INCOME" ? "Delete this income?" : "Delete this expense?"}
        onConfirm={async () => {
          const balanceSync = await deleteExpense(expense.id);
          toast.success(expense.type === "INCOME" ? "Income deleted" : "Expense deleted");
          onDeleted(expense.id);
          onBalanceSync(balanceSync);
        }}
      />
    </motion.div>
  );
}
