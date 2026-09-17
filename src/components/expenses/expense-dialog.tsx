"use client";

import { useEffect, useState } from "react";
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
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PaymentMethodIcon } from "@/components/expenses/payment-method-icon";
import { cn } from "@/lib/utils";
import {
  categoriesForType,
  expenseSchema,
  paymentMethodLabels,
  paymentMethods,
  type ExpenseInput,
  type PaymentMethod,
  type TransactionType,
} from "@/lib/validations/expense";
import { createExpense, updateExpense } from "@/actions/expenses";

export type ExpenseDialogExpense = {
  id: string;
  type: TransactionType;
  amount: number;
  currency: string;
  category: string;
  paymentMethod: PaymentMethod;
  note: string | null;
  date: Date;
};

function ExpenseForm({
  expense,
  defaultCurrency,
  onSaved,
}: {
  expense: ExpenseDialogExpense | null;
  defaultCurrency: string;
  onSaved: (expense: ExpenseDialogExpense) => void;
}) {
  const [datePopoverOpen, setDatePopoverOpen] = useState(false);
  const {
    register,
    handleSubmit,
    control,
    watch,
    getValues,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<ExpenseInput>({
    resolver: zodResolver(expenseSchema),
    defaultValues: expense
      ? {
          type: expense.type,
          amount: expense.amount,
          currency: expense.currency,
          category: expense.category,
          paymentMethod: expense.paymentMethod,
          note: expense.note ?? "",
          date: expense.date,
        }
      : {
          type: "EXPENSE",
          amount: 0,
          currency: defaultCurrency,
          category: categoriesForType("EXPENSE")[0],
          paymentMethod: "CASH",
          note: "",
          date: new Date(),
        },
  });

  const type = watch("type");
  const categories = categoriesForType(type);

  useEffect(() => {
    if (!categories.includes(getValues("category"))) {
      setValue("category", categories[0]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type]);

  async function onSubmit(data: ExpenseInput) {
    try {
      if (expense) {
        const saved = await updateExpense(expense.id, data);
        toast.success(data.type === "INCOME" ? "Income updated" : "Expense updated");
        onSaved(saved);
      } else {
        const saved = await createExpense(data);
        toast.success(data.type === "INCOME" ? "Income added" : "Expense added");
        onSaved(saved);
      }
    } catch {
      toast.error("Something went wrong. Please try again.");
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <Controller
        control={control}
        name="type"
        render={({ field }) => (
          <Tabs value={field.value} onValueChange={(value) => value && field.onChange(value)}>
            <TabsList className="w-full">
              <TabsTrigger value="EXPENSE" className="flex-1">
                Expense
              </TabsTrigger>
              <TabsTrigger value="INCOME" className="flex-1">
                Income
              </TabsTrigger>
            </TabsList>
          </Tabs>
        )}
      />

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
                {categories.map((c) => (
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
        <Label>Payment method</Label>
        <Controller
          control={control}
          name="paymentMethod"
          render={({ field }) => (
            <Select value={field.value} onValueChange={field.onChange}>
              <SelectTrigger className="w-full">
                <SelectValue>
                  {(value: PaymentMethod | null) =>
                    value && (
                      <span className="flex items-center gap-2">
                        <PaymentMethodIcon method={value} className="size-4" />
                        {paymentMethodLabels[value]}
                      </span>
                    )
                  }
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {paymentMethods.map((method) => (
                  <SelectItem key={method} value={method} label={paymentMethodLabels[method]}>
                    <span className="flex items-center gap-2">
                      <PaymentMethodIcon method={method} className="size-4" />
                      {paymentMethodLabels[method]}
                    </span>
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
          {expense ? "Save changes" : type === "INCOME" ? "Add income" : "Add expense"}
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
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  expense: ExpenseDialogExpense | null;
  defaultCurrency: string;
  onSaved: (expense: ExpenseDialogExpense) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {expense
              ? expense.type === "INCOME"
                ? "Edit income"
                : "Edit expense"
              : "New transaction"}
          </DialogTitle>
        </DialogHeader>

        {open && (
          <ExpenseForm
            key={expense?.id ?? "new"}
            expense={expense}
            defaultCurrency={defaultCurrency}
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
