"use client";

import { useEffect, useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarIcon, Loader2, Plus } from "lucide-react";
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
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PaymentMethodIcon } from "@/components/expenses/payment-method-icon";
import { CategoryDialog } from "@/components/categories/category-dialog";
import type { CategoryRow } from "@/components/categories/categories-view";
import { cn } from "@/lib/utils";
import {
  expenseSchema,
  paymentSourceLabels,
  type ExpenseInput,
  type PaymentSource,
  type TransactionType,
} from "@/lib/validations/expense";
import { createExpense, updateExpense, type BalanceSync } from "@/actions/expenses";

export type ExpenseDialogExpense = {
  id: string;
  type: TransactionType;
  amount: number;
  currency: string;
  categoryId: string | null;
  category: { id: string; name: string } | null;
  paymentSource: PaymentSource;
  bankAccountId: string | null;
  creditCardId: string | null;
  bankAccount: { id: string; name: string } | null;
  creditCard: { id: string; name: string } | null;
  note: string | null;
  date: Date;
};

export type PaymentOption = { id: string; name: string };

// Encodes which bank account/credit card is selected into a single Select value.
const CASH_VALUE = "CASH";
const bankValue = (id: string) => `BANK:${id}`;
const cardValue = (id: string) => `CARD:${id}`;
const ADD_CATEGORY_VALUE = "__add_category__";

function ExpenseForm({
  expense,
  defaultCurrency,
  bankAccounts,
  creditCards,
  categories,
  onCategoryCreated,
  onSaved,
  onBalanceSync,
}: {
  expense: ExpenseDialogExpense | null;
  defaultCurrency: string;
  bankAccounts: PaymentOption[];
  creditCards: PaymentOption[];
  categories: CategoryRow[];
  onCategoryCreated: (category: CategoryRow) => void;
  onSaved: (expense: ExpenseDialogExpense) => void;
  onBalanceSync: (sync: BalanceSync) => void;
}) {
  const [datePopoverOpen, setDatePopoverOpen] = useState(false);
  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false);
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
          categoryId: expense.categoryId ?? "",
          paymentSource: expense.paymentSource,
          bankAccountId: expense.bankAccountId,
          creditCardId: expense.creditCardId,
          note: expense.note ?? "",
          date: expense.date,
        }
      : {
          type: "EXPENSE",
          amount: 0,
          currency: defaultCurrency,
          categoryId: categories.find((c) => c.type === "EXPENSE")?.id ?? "",
          paymentSource: "CASH",
          bankAccountId: null,
          creditCardId: null,
          note: "",
          date: new Date(),
        },
  });

  const type = watch("type");
  const paymentSource = watch("paymentSource");
  const bankAccountId = watch("bankAccountId");
  const creditCardId = watch("creditCardId");
  const categoryOptions = categories.filter((c) => c.type === type);

  const paymentValue =
    paymentSource === "BANK_ACCOUNT" && bankAccountId
      ? bankValue(bankAccountId)
      : paymentSource === "CREDIT_CARD" && creditCardId
        ? cardValue(creditCardId)
        : CASH_VALUE;

  function handlePaymentChange(value: string | null) {
    if (!value || value === CASH_VALUE) {
      setValue("paymentSource", "CASH");
      setValue("bankAccountId", null);
      setValue("creditCardId", null);
    } else if (value.startsWith("BANK:")) {
      setValue("paymentSource", "BANK_ACCOUNT");
      setValue("bankAccountId", value.slice(5));
      setValue("creditCardId", null);
    } else if (value.startsWith("CARD:")) {
      setValue("paymentSource", "CREDIT_CARD");
      setValue("creditCardId", value.slice(5));
      setValue("bankAccountId", null);
    }
  }

  useEffect(() => {
    const currentId = getValues("categoryId");
    if (!categories.some((c) => c.type === type && c.id === currentId)) {
      setValue("categoryId", categories.find((c) => c.type === type)?.id ?? "");
    }
    // Income can't be paid into a credit card — fall back to cash.
    if (type === "INCOME" && getValues("paymentSource") === "CREDIT_CARD") {
      setValue("paymentSource", "CASH");
      setValue("creditCardId", null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type]);

  async function onSubmit(data: ExpenseInput) {
    try {
      if (expense) {
        const { expense: saved, balanceSync } = await updateExpense(expense.id, data);
        toast.success(data.type === "INCOME" ? "Income updated" : "Expense updated");
        onSaved(saved);
        onBalanceSync(balanceSync);
      } else {
        const { expense: saved, balanceSync } = await createExpense(data);
        toast.success(data.type === "INCOME" ? "Income added" : "Expense added");
        onSaved(saved);
        onBalanceSync(balanceSync);
      }
    } catch {
      toast.error("Something went wrong. Please try again.");
    }
  }

  return (
    <>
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
        <Label htmlFor="category">Category</Label>
        <Controller
          control={control}
          name="categoryId"
          render={({ field }) => (
            <Select
              value={field.value}
              onValueChange={(value) => {
                if (value === ADD_CATEGORY_VALUE) {
                  setCategoryDialogOpen(true);
                  return;
                }
                if (value) field.onChange(value);
              }}
            >
              <SelectTrigger id="category" className="w-full">
                <SelectValue placeholder="Select a category">
                  {(value: string | null) =>
                    categoryOptions.find((c) => c.id === value)?.name ?? "Select a category"
                  }
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {categoryOptions.map((c) => (
                  <SelectItem key={c.id} value={c.id} label={c.name}>
                    {c.name}
                  </SelectItem>
                ))}
                <SelectSeparator />
                <SelectItem value={ADD_CATEGORY_VALUE} label="Add category">
                  <span className="flex items-center gap-2 text-primary">
                    <Plus className="size-3.5" />
                    Add category
                  </span>
                </SelectItem>
              </SelectContent>
            </Select>
          )}
        />
        {errors.categoryId && (
          <p className="text-sm text-destructive">{errors.categoryId.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label>{type === "INCOME" ? "Received into" : "Paid with"}</Label>
        <Select value={paymentValue} onValueChange={handlePaymentChange}>
          <SelectTrigger className="w-full">
            <SelectValue>
              {() => (
                <span className="flex items-center gap-2">
                  <PaymentMethodIcon method={paymentSource} className="size-4" />
                  {paymentSource === "BANK_ACCOUNT"
                    ? bankAccounts.find((a) => a.id === bankAccountId)?.name ??
                      paymentSourceLabels.BANK_ACCOUNT
                    : paymentSource === "CREDIT_CARD"
                      ? creditCards.find((c) => c.id === creditCardId)?.name ??
                        paymentSourceLabels.CREDIT_CARD
                      : paymentSourceLabels.CASH}
                </span>
              )}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={CASH_VALUE} label={paymentSourceLabels.CASH}>
              <span className="flex items-center gap-2">
                <PaymentMethodIcon method="CASH" className="size-4" />
                {paymentSourceLabels.CASH}
              </span>
            </SelectItem>
            {bankAccounts.map((account) => (
              <SelectItem key={account.id} value={bankValue(account.id)} label={account.name}>
                <span className="flex items-center gap-2">
                  <PaymentMethodIcon method="BANK_ACCOUNT" className="size-4" />
                  {account.name}
                </span>
              </SelectItem>
            ))}
            {type === "EXPENSE" &&
              creditCards.map((card) => (
                <SelectItem key={card.id} value={cardValue(card.id)} label={card.name}>
                  <span className="flex items-center gap-2">
                    <PaymentMethodIcon method="CREDIT_CARD" className="size-4" />
                    {card.name}
                  </span>
                </SelectItem>
              ))}
          </SelectContent>
        </Select>
        {bankAccounts.length === 0 && creditCards.length === 0 && (
          <p className="text-sm text-muted-foreground">
            Add a bank account or credit card in the tabs above to select one here.
          </p>
        )}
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

    {/*
      Rendered outside the <form> above on purpose: Dialog portals to
      document.body in the DOM, but a submit event from its nested form
      still bubbles up through the React tree (not the DOM tree) and would
      otherwise also trigger the transaction form's onSubmit.
    */}
    <CategoryDialog
      key={type}
      open={categoryDialogOpen}
      onOpenChange={setCategoryDialogOpen}
      type={type}
      category={null}
      showBudget={false}
      onSaved={(created) => {
        onCategoryCreated(created);
        setValue("categoryId", created.id);
      }}
    />
    </>
  );
}

export function ExpenseDialog({
  open,
  onOpenChange,
  expense,
  defaultCurrency,
  bankAccounts,
  creditCards,
  categories,
  onCategoryCreated,
  onSaved,
  onBalanceSync,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  expense: ExpenseDialogExpense | null;
  defaultCurrency: string;
  bankAccounts: PaymentOption[];
  creditCards: PaymentOption[];
  categories: CategoryRow[];
  onCategoryCreated: (category: CategoryRow) => void;
  onSaved: (expense: ExpenseDialogExpense) => void;
  onBalanceSync: (sync: BalanceSync) => void;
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
            bankAccounts={bankAccounts}
            creditCards={creditCards}
            categories={categories}
            onCategoryCreated={onCategoryCreated}
            onBalanceSync={onBalanceSync}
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
