"use client";

import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";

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
import { createCategory, updateCategory } from "@/actions/categories";
import type { CategoryRow } from "@/components/categories/categories-view";
import type { TransactionType } from "@/lib/validations/expense";

const formSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(50),
  budget: z.number().nonnegative("Budget can't be negative").max(1_000_000_000).nullable(),
});
type FormInput = z.infer<typeof formSchema>;

function CategoryForm({
  type,
  category,
  showBudget,
  onSaved,
}: {
  type: TransactionType;
  category: CategoryRow | null;
  showBudget: boolean;
  onSaved: (category: CategoryRow) => void;
}) {
  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<FormInput>({
    resolver: zodResolver(formSchema),
    defaultValues: { name: category?.name ?? "", budget: category?.budget ?? null },
  });

  const canHaveBudget = showBudget && type === "EXPENSE";

  async function onSubmit(data: FormInput) {
    try {
      const saved = category
        ? await updateCategory(category.id, {
            name: data.name,
            budget: canHaveBudget ? data.budget : null,
          })
        : await createCategory({
            name: data.name,
            type,
            budget: canHaveBudget ? data.budget : null,
          });
      toast.success(category ? "Category updated" : "Category added");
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
      {canHaveBudget && (
        <div className="space-y-2">
          <Label htmlFor="category-budget">Monthly budget</Label>
          <Controller
            control={control}
            name="budget"
            render={({ field }) => (
              <Input
                id="category-budget"
                type="number"
                step="0.01"
                min="0"
                placeholder="No limit"
                value={field.value ?? ""}
                onChange={(e) =>
                  field.onChange(e.target.value === "" ? null : Number(e.target.value))
                }
              />
            )}
          />
          <p className="text-sm text-muted-foreground">
            Leave blank for no limit. Checked against this category&apos;s spend each calendar
            month.
          </p>
          {errors.budget && <p className="text-sm text-destructive">{errors.budget.message}</p>}
        </div>
      )}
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
  showBudget = true,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  type: TransactionType;
  category: CategoryRow | null;
  showBudget?: boolean;
  onSaved: (category: CategoryRow) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>
            {category
              ? "Edit category"
              : `New ${type === "INCOME" ? "income" : "expense"} category`}
          </DialogTitle>
        </DialogHeader>
        {open && (
          <CategoryForm
            key={category?.id ?? "new"}
            type={type}
            category={category}
            showBudget={showBudget}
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
