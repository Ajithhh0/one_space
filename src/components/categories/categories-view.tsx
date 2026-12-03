"use client";

import { useMemo, useState, type Dispatch, type SetStateAction } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { endOfMonth, isWithinInterval, startOfMonth } from "date-fns";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { ConfirmDeleteDialog } from "@/components/shared/confirm-delete-dialog";
import { CategoryDialog } from "@/components/categories/category-dialog";
import { deleteCategory } from "@/actions/categories";
import { cn } from "@/lib/utils";
import type { TransactionType } from "@/lib/validations/expense";

export type CategoryRow = {
  id: string;
  name: string;
  type: TransactionType;
  budget: number | null;
  loanId: string | null;
  creditCardId: string | null;
};

/** The slice of a transaction this view needs to compute this month's spend per category. */
export type BudgetTransaction = {
  categoryId: string | null;
  type: TransactionType;
  amount: number;
  currency: string;
  date: Date;
};

function CategoryActions({
  category,
  onEdit,
  onDelete,
}: {
  category: CategoryRow;
  onEdit: (category: CategoryRow) => void;
  onDelete: (category: CategoryRow) => void;
}) {
  const linked = category.loanId ? "Loan" : category.creditCardId ? "Card" : null;
  if (linked) {
    return (
      <Badge variant="secondary" className="text-[10px]">
        {linked}
      </Badge>
    );
  }
  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        aria-label={`Edit ${category.name}`}
        onClick={() => onEdit(category)}
        className="text-muted-foreground hover:text-foreground"
      >
        <Pencil className="size-3" />
      </button>
      <button
        type="button"
        aria-label={`Delete ${category.name}`}
        onClick={() => onDelete(category)}
        className="text-muted-foreground hover:text-destructive"
      >
        <Trash2 className="size-3" />
      </button>
    </div>
  );
}

function ExpenseCategoryRow({
  category,
  spent,
  currency,
  onEdit,
  onDelete,
}: {
  category: CategoryRow;
  spent: number;
  currency: string;
  onEdit: (category: CategoryRow) => void;
  onDelete: (category: CategoryRow) => void;
}) {
  const budget = category.budget;
  const over = budget != null && spent > budget;
  const pct = budget ? Math.min(100, (spent / budget) * 100) : 0;

  return (
    <div className="glass space-y-1.5 rounded-xl px-3 py-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium">{category.name}</span>
        <CategoryActions category={category} onEdit={onEdit} onDelete={onDelete} />
      </div>
      {budget != null ? (
        <>
          <Progress
            value={pct}
            className={cn(over && "[&_[data-slot=progress-indicator]]:bg-destructive")}
          />
          <p className={cn("text-xs", over ? "text-destructive" : "text-muted-foreground")}>
            {currency} {spent.toFixed(2)} / {currency} {budget.toFixed(2)}
            {over ? " — over budget" : ""}
          </p>
        </>
      ) : (
        <p className="text-xs text-muted-foreground">No budget set</p>
      )}
    </div>
  );
}

function IncomeCategoryChip({
  category,
  onEdit,
  onDelete,
}: {
  category: CategoryRow;
  onEdit: (category: CategoryRow) => void;
  onDelete: (category: CategoryRow) => void;
}) {
  return (
    <span className="glass flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm">
      {category.name}
      <CategoryActions category={category} onEdit={onEdit} onDelete={onDelete} />
    </span>
  );
}

export function CategoriesView({
  categories,
  transactions,
  defaultCurrency,
  onCategoriesChange: setCategories,
}: {
  categories: CategoryRow[];
  transactions: BudgetTransaction[];
  defaultCurrency: string;
  onCategoriesChange: Dispatch<SetStateAction<CategoryRow[]>>;
}) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogType, setDialogType] = useState<TransactionType>("EXPENSE");
  const [editing, setEditing] = useState<CategoryRow | null>(null);
  const [deleting, setDeleting] = useState<CategoryRow | null>(null);

  const monthSpendByCategory = useMemo(() => {
    const now = new Date();
    const range = { start: startOfMonth(now), end: endOfMonth(now) };
    const totals = new Map<string, number>();
    for (const t of transactions) {
      if (t.type !== "EXPENSE" || !t.categoryId) continue;
      if (!isWithinInterval(t.date, range)) continue;
      totals.set(t.categoryId, (totals.get(t.categoryId) ?? 0) + t.amount);
    }
    return totals;
  }, [transactions]);

  const expenseCategories = categories.filter((c) => c.type === "EXPENSE");
  const incomeCategories = categories.filter((c) => c.type === "INCOME");

  function openAdd(type: TransactionType) {
    setDialogType(type);
    setEditing(null);
    setDialogOpen(true);
  }

  function openEdit(category: CategoryRow) {
    setDialogType(category.type);
    setEditing(category);
    setDialogOpen(true);
  }

  function handleSaved(saved: CategoryRow) {
    setCategories((prev) => {
      const exists = prev.some((c) => c.id === saved.id);
      return exists ? prev.map((c) => (c.id === saved.id ? saved : c)) : [...prev, saved];
    });
  }

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-lg font-semibold">Categories</h3>
        <p className="text-sm text-muted-foreground">
          Your own list — add, rename or remove freely. Set a monthly budget on an expense
          category to see when you&apos;ve overspent. Loan and credit card categories are managed
          from
          their own tabs.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
            <CardTitle className="text-base">Expense categories</CardTitle>
            <Button variant="outline" size="sm" onClick={() => openAdd("EXPENSE")}>
              <Plus className="size-3.5" />
              Add
            </Button>
          </CardHeader>
          <CardContent className="space-y-2">
            {expenseCategories.length === 0 ? (
              <p className="text-sm text-muted-foreground">No categories yet.</p>
            ) : (
              expenseCategories.map((category) => (
                <ExpenseCategoryRow
                  key={category.id}
                  category={category}
                  spent={monthSpendByCategory.get(category.id) ?? 0}
                  currency={defaultCurrency}
                  onEdit={openEdit}
                  onDelete={setDeleting}
                />
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
            <CardTitle className="text-base">Income categories</CardTitle>
            <Button variant="outline" size="sm" onClick={() => openAdd("INCOME")}>
              <Plus className="size-3.5" />
              Add
            </Button>
          </CardHeader>
          <CardContent>
            {incomeCategories.length === 0 ? (
              <p className="text-sm text-muted-foreground">No categories yet.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {incomeCategories.map((category) => (
                  <IncomeCategoryChip
                    key={category.id}
                    category={category}
                    onEdit={openEdit}
                    onDelete={setDeleting}
                  />
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <CategoryDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        type={dialogType}
        category={editing}
        onSaved={handleSaved}
      />

      <ConfirmDeleteDialog
        open={!!deleting}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={deleting ? `Delete "${deleting.name}"?` : undefined}
        description="Past transactions logged under it keep their amount but lose this category."
        onConfirm={async () => {
          if (!deleting) return;
          await deleteCategory(deleting.id);
          toast.success("Category deleted");
          setCategories((prev) => prev.filter((c) => c.id !== deleting.id));
        }}
      />
    </div>
  );
}
