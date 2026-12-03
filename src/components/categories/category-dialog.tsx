"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { categorySchema, type CategoryInput } from "@/lib/validations/category";
import { createCategory, renameCategory } from "@/actions/categories";
import type { CategoryRow } from "@/components/categories/categories-view";
import type { TransactionType } from "@/lib/validations/expense";

function CategoryForm({
  type,
  category,
  onSaved,
}: {
  type: TransactionType;
  category: CategoryRow | null;
  onSaved: (category: CategoryRow) => void;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CategoryInput>({
    resolver: zodResolver(categorySchema),
    defaultValues: { name: category?.name ?? "", type },
  });

  async function onSubmit(data: CategoryInput) {
    try {
      const saved = category
        ? await renameCategory(category.id, { name: data.name })
        : await createCategory({ name: data.name, type });
      toast.success(category ? "Category renamed" : "Category added");
      onSaved(saved);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="category-name">Name</Label>
        <Input id="category-name" autoFocus placeholder="e.g. Pet care" {...register("name")} />
        {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
      </div>
      <DialogFooter>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="size-4 animate-spin" />}
          {category ? "Save changes" : "Add category"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function CategoryDialog({
  open,
  onOpenChange,
  type,
  category,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  type: TransactionType;
  category: CategoryRow | null;
  onSaved: (category: CategoryRow) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>
            {category
              ? "Rename category"
              : `New ${type === "INCOME" ? "income" : "expense"} category`}
          </DialogTitle>
        </DialogHeader>
        {open && (
          <CategoryForm
            key={category?.id ?? "new"}
            type={type}
            category={category}
            onSaved={(saved) => {
              onSaved(saved);
              onOpenChange(false);
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
