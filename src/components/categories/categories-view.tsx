"use client";

import { useState, type Dispatch, type SetStateAction } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ConfirmDeleteDialog } from "@/components/shared/confirm-delete-dialog";
import { CategoryDialog } from "@/components/categories/category-dialog";
import { deleteCategory } from "@/actions/categories";
import type { TransactionType } from "@/lib/validations/expense";

export type CategoryRow = {
  id: string;
  name: string;
  type: TransactionType;
  loanId: string | null;
  creditCardId: string | null;
};

function CategorySection({
  type,
  categories,
  onAdd,
  onEdit,
  onDelete,
}: {
  type: TransactionType;
  categories: CategoryRow[];
  onAdd: () => void;
  onEdit: (category: CategoryRow) => void;
  onDelete: (category: CategoryRow) => void;
}) {
  const items = categories.filter((c) => c.type === type);
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
        <CardTitle className="text-base">
          {type === "INCOME" ? "Income categories" : "Expense categories"}
        </CardTitle>
        <Button variant="outline" size="sm" onClick={onAdd}>
          <Plus className="size-3.5" />
          Add
        </Button>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground">No categories yet.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {items.map((category) => {
              const linked = category.loanId ? "Loan" : category.creditCardId ? "Card" : null;
              return (
                <span
                  key={category.id}
                  className="glass flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm"
                >
                  {category.name}
                  {linked ? (
                    <Badge variant="secondary" className="text-[10px]">
                      {linked}
                    </Badge>
                  ) : (
                    <>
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
                    </>
                  )}
                </span>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function CategoriesView({
  categories,
  onCategoriesChange: setCategories,
}: {
  categories: CategoryRow[];
  onCategoriesChange: Dispatch<SetStateAction<CategoryRow[]>>;
}) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogType, setDialogType] = useState<TransactionType>("EXPENSE");
  const [editing, setEditing] = useState<CategoryRow | null>(null);
  const [deleting, setDeleting] = useState<CategoryRow | null>(null);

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
          Your own list — add, rename or remove freely. Loan and credit card categories are
          managed from their own tabs.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <CategorySection
          type="EXPENSE"
          categories={categories}
          onAdd={() => openAdd("EXPENSE")}
          onEdit={openEdit}
          onDelete={setDeleting}
        />
        <CategorySection
          type="INCOME"
          categories={categories}
          onAdd={() => openAdd("INCOME")}
          onEdit={openEdit}
          onDelete={setDeleting}
        />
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
