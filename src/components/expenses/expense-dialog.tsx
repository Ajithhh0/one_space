"use client";

import { useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarIcon, Loader2 } from "lucide-react";
import { format } from "date-fns";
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
import { Textarea } from "@/components/ui/textarea";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { expenseCategories, expenseSchema, type ExpenseInput } from "@/lib/validations/expense";
import { createExpense, updateExpense } from "@/actions/expenses";

export type ExpenseDialogExpense = {
  id: string;
  amount: number;
  currency: string;
  category: string;
  note: string | null;
  date: Date;
};

function ExpenseForm({
  expense,
  defaultCurrency,
  onDone,
}: {
  expense: ExpenseDialogExpense | null;
  defaultCurrency: string;
  onDone: () => void;
}) {
  const [datePopoverOpen, setDatePopoverOpen] = useState(false);
  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<ExpenseInput>({
    resolver: zodResolver(expenseSchema),
    defaultValues: expense
      ? {
          amount: expense.amount,
          currency: expense.currency,
          category: expense.category,
          note: expense.note ?? "",
          date: expense.date,
        }
      : {
          amount: 0,
          currency: defaultCurrency,
          category: expenseCategories[0],
          note: "",
          date: new Date(),
        },
  });

  async function onSubmit(data: ExpenseInput) {
    try {
      if (expense) {
        await updateExpense(expense.id, data);
        toast.success("Expense updated");
      } else {
        await createExpense(data);
        toast.success("Expense added");
      }
      onDone();
    } catch {
      toast.error("Something went wrong. Please try again.");
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="grid grid-cols-[1fr_auto] gap-3">
        <div className="space-y-2">
          <Label htmlFor="amount">Amount</Label>
          <Input
            id="amount"
            type="number"
            step="0.01"
            min="0"
            autoFocus
            defaultValue={expense?.amount ?? 0}
            {...register("amount", { valueAsNumber: true })}
          />
          {errors.amount && <p className="text-sm text-destructive">{errors.amount.message}</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="currency">Currency</Label>
          <Input
            id="currency"
            maxLength={3}
            className="w-20 uppercase"
            defaultValue={expense?.currency ?? defaultCurrency}
            {...register("currency")}
          />
          {errors.currency && (
            <p className="text-sm text-destructive">{errors.currency.message}</p>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <Label>Category</Label>
        <Controller
          control={control}
          name="category"
          render={({ field }) => (
            <Select value={field.value} onValueChange={field.onChange}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {expenseCategories.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
      </div>

      <div className="space-y-2">
        <Label>Date</Label>
        <Controller
          control={control}
          name="date"
          render={({ field }) => (
            <Popover open={datePopoverOpen} onOpenChange={setDatePopoverOpen}>
              <PopoverTrigger
                render={
                  <Button
                    type="button"
                    variant="outline"
                    className={cn(
                      "w-full justify-start font-normal",
                      !field.value && "text-muted-foreground",
                    )}
                  />
                }
              >
                <CalendarIcon className="size-4" />
                {field.value ? format(field.value, "PPP") : "Pick a date"}
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={field.value}
                  onSelect={(date) => {
                    if (date) field.onChange(date);
                    setDatePopoverOpen(false);
                  }}
                  autoFocus
                />
              </PopoverContent>
            </Popover>
          )}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="note">Note</Label>
        <Textarea id="note" rows={2} defaultValue={expense?.note ?? ""} {...register("note")} />
      </div>

      <DialogFooter>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="size-4 animate-spin" />}
          {expense ? "Save changes" : "Add expense"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function ExpenseDialog({
  open,
  onOpenChange,
  expense,
  defaultCurrency,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  expense: ExpenseDialogExpense | null;
  defaultCurrency: string;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{expense ? "Edit expense" : "New expense"}</DialogTitle>
        </DialogHeader>

        {open && (
          <ExpenseForm
            key={expense?.id ?? "new"}
            expense={expense}
            defaultCurrency={defaultCurrency}
            onDone={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
