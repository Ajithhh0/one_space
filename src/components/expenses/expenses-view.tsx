"use client";

import { useMemo, useState, type Dispatch, type SetStateAction } from "react";
import { AnimatePresence } from "framer-motion";
import { Download, Plus, Wallet } from "lucide-react";
import {
  endOfMonth,
  endOfWeek,
  endOfYear,
  format,
  isWithinInterval,
  startOfMonth,
  startOfWeek,
  startOfYear,
} from "date-fns";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CategoryChart } from "@/components/expenses/category-chart";
import { ExpenseRow } from "@/components/expenses/expense-row";
import {
  ExpenseDialog,
  type ExpenseDialogExpense,
  type CreditCardPaymentOption,
} from "@/components/expenses/expense-dialog";
import { exportTransactionsToExcel } from "@/lib/export-transactions";
import type { BalanceSync } from "@/actions/expenses";
import type { CategoryRow } from "@/components/categories/categories-view";
import type { BankAccountRow } from "@/components/bank-accounts/bank-accounts-view";

type Expense = ExpenseDialogExpense;

const periods = ["week", "month", "year", "all"] as const;
type Period = (typeof periods)[number];

const periodLabels: Record<Period, string> = {
  week: "This week",
  month: "This month",
  year: "This year",
  all: "All time",
};

function periodRange(period: Period, now: Date) {
  switch (period) {
    case "week":
      return { start: startOfWeek(now), end: endOfWeek(now) };
    case "month":
      return { start: startOfMonth(now), end: endOfMonth(now) };
    case "year":
      return { start: startOfYear(now), end: endOfYear(now) };
    case "all":
      return null;
  }
}

export function ExpensesView({
  expenses,
  onExpensesChange: setExpenses,
  defaultCurrency,
  cashBalance,
  bankAccounts,
  creditCards,
  categories,
  onCategoryCreated,
  onBalanceSync,
}: {
  expenses: Expense[];
  onExpensesChange: Dispatch<SetStateAction<Expense[]>>;
  defaultCurrency: string;
  cashBalance: number;
  bankAccounts: BankAccountRow[];
  creditCards: CreditCardPaymentOption[];
  categories: CategoryRow[];
  onCategoryCreated: (category: CategoryRow) => void;
  onBalanceSync: (sync: BalanceSync) => void;
}) {
  const currencies = useMemo(
    () => Array.from(new Set(expenses.map((e) => e.currency))).sort(),
    [expenses],
  );
  const [currency, setCurrency] = useState(
    currencies.includes(defaultCurrency) ? defaultCurrency : (currencies[0] ?? defaultCurrency),
  );
  const [period, setPeriod] = useState<Period>("month");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Expense | null>(null);

  const activeCurrency = currencies.includes(currency) ? currency : (currencies[0] ?? defaultCurrency);

  const currencyTransactions = useMemo(
    () => expenses.filter((e) => e.currency === activeCurrency),
    [expenses, activeCurrency],
  );

  const periodTransactions = useMemo(() => {
    const range = periodRange(period, new Date());
    if (!range) return currencyTransactions;
    return currencyTransactions.filter((e) => isWithinInterval(e.date, range));
  }, [currencyTransactions, period]);

  const totalIncome = periodTransactions
    .filter((e) => e.type === "INCOME")
    .reduce((sum, e) => sum + e.amount, 0);
  const totalExpense = periodTransactions
    .filter((e) => e.type === "EXPENSE")
    .reduce((sum, e) => sum + e.amount, 0);

  // Actual money on hand right now — cash plus every bank account in this
  // currency — not a period-filtered figure like Income/Expenses above.
  // Cash has no currency of its own; it's tracked in the account's default.
  const totalBalance =
    (activeCurrency === defaultCurrency ? cashBalance : 0) +
    bankAccounts
      .filter((a) => a.currency === activeCurrency)
      .reduce((sum, a) => sum + a.balance, 0);

  const categoryData = useMemo(() => {
    const totals = new Map<string, number>();
    for (const e of periodTransactions) {
      if (e.type !== "EXPENSE") continue;
      const name = e.category?.name ?? "Uncategorized";
      totals.set(name, (totals.get(name) ?? 0) + e.amount);
    }
    return Array.from(totals, ([category, total]) => ({ category, total })).sort(
      (a, b) => b.total - a.total,
    );
  }, [periodTransactions]);

  const groups = useMemo(() => {
    const map = new Map<string, Expense[]>();
    for (const e of periodTransactions) {
      const key = format(e.date, "MMMM yyyy");
      map.set(key, [...(map.get(key) ?? []), e]);
    }
    return Array.from(map.entries());
  }, [periodTransactions]);

  function handleSaved(saved: Expense) {
    setExpenses((prev) => {
      const exists = prev.some((e) => e.id === saved.id);
      if (exists) return prev.map((e) => (e.id === saved.id ? saved : e));
      return [saved, ...prev];
    });
  }

  function handleDeleted(id: string) {
    setExpenses((prev) => prev.filter((e) => e.id !== id));
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-lg font-semibold">
          {currencies.length > 1 ? "Overview" : `Overview (${activeCurrency})`}
        </h2>
        <div className="flex items-center gap-2">
          {currencies.length > 1 && (
            <Select
              value={activeCurrency}
              onValueChange={(value) => setCurrency(value ?? defaultCurrency)}
            >
              <SelectTrigger className="w-24">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {currencies.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          <Button
            variant="outline"
            onClick={() =>
              exportTransactionsToExcel(periodTransactions, `${activeCurrency}-${period}`)
            }
            disabled={periodTransactions.length === 0}
          >
            <Download className="size-4" />
            Export
          </Button>
          <Button
            onClick={() => {
              setEditing(null);
              setDialogOpen(true);
            }}
          >
            <Plus className="size-4" />
            Add transaction
          </Button>
        </div>
      </div>

      <Tabs value={period} onValueChange={(value) => value && setPeriod(value as Period)}>
        <TabsList>
          {periods.map((p) => (
            <TabsTrigger key={p} value={p}>
              {periodLabels[p]}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Income</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400">
              {activeCurrency} {totalIncome.toFixed(2)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Expenses</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold tracking-tight">
              {activeCurrency} {totalExpense.toFixed(2)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Balance</CardTitle>
          </CardHeader>
          <CardContent>
            <p
              className={`text-3xl font-bold tracking-tight ${totalBalance < 0 ? "text-destructive" : "text-emerald-600 dark:text-emerald-400"}`}
            >
              {activeCurrency} {totalBalance.toFixed(2)}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">Across cash and bank accounts</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            Expenses by category
          </CardTitle>
        </CardHeader>
        <CardContent>
          <CategoryChart data={categoryData} currency={activeCurrency} />
        </CardContent>
      </Card>

      {periodTransactions.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border py-20 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Wallet className="size-6" />
          </span>
          <p className="text-sm text-muted-foreground">
            No transactions {period === "all" ? "yet" : periodLabels[period].toLowerCase()} —
            log your first one.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {groups.map(([month, items]) => (
            <div key={month} className="space-y-2">
              <h3 className="text-sm font-medium text-muted-foreground">{month}</h3>
              <div className="space-y-2">
                <AnimatePresence mode="popLayout">
                  {items.map((expense) => (
                    <ExpenseRow
                      key={expense.id}
                      expense={expense}
                      onEdit={(e) => {
                        setEditing(e);
                        setDialogOpen(true);
                      }}
                      onDeleted={handleDeleted}
                      onBalanceSync={onBalanceSync}
                    />
                  ))}
                </AnimatePresence>
              </div>
            </div>
          ))}
        </div>
      )}

      <ExpenseDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        expense={editing}
        defaultCurrency={defaultCurrency}
        bankAccounts={bankAccounts}
        creditCards={creditCards}
        categories={categories}
        onCategoryCreated={onCategoryCreated}
        onSaved={handleSaved}
        onBalanceSync={onBalanceSync}
      />
    </div>
  );
}
