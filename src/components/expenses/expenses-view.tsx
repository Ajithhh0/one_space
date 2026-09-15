"use client";

import { useMemo, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { Plus, Wallet } from "lucide-react";
import { format, isSameMonth } from "date-fns";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CategoryChart } from "@/components/expenses/category-chart";
import { ExpenseRow } from "@/components/expenses/expense-row";
import { ExpenseDialog, type ExpenseDialogExpense } from "@/components/expenses/expense-dialog";

type Expense = ExpenseDialogExpense;

export function ExpensesView({
  expenses,
  defaultCurrency,
}: {
  expenses: Expense[];
  defaultCurrency: string;
}) {
  const currencies = useMemo(
    () => Array.from(new Set(expenses.map((e) => e.currency))).sort(),
    [expenses],
  );
  const [currency, setCurrency] = useState(
    currencies.includes(defaultCurrency) ? defaultCurrency : (currencies[0] ?? defaultCurrency),
  );
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Expense | null>(null);

  const activeCurrency = currencies.includes(currency) ? currency : (currencies[0] ?? defaultCurrency);

  const monthExpenses = useMemo(
    () => expenses.filter((e) => e.currency === activeCurrency && isSameMonth(e.date, new Date())),
    [expenses, activeCurrency],
  );

  const monthTotal = monthExpenses.reduce((sum, e) => sum + e.amount, 0);

  const categoryData = useMemo(() => {
    const totals = new Map<string, number>();
    for (const e of monthExpenses) {
      totals.set(e.category, (totals.get(e.category) ?? 0) + e.amount);
    }
    return Array.from(totals, ([category, total]) => ({ category, total })).sort(
      (a, b) => b.total - a.total,
    );
  }, [monthExpenses]);

  const groups = useMemo(() => {
    const map = new Map<string, Expense[]>();
    for (const e of expenses) {
      const key = format(e.date, "MMMM yyyy");
      map.set(key, [...(map.get(key) ?? []), e]);
    }
    return Array.from(map.entries());
  }, [expenses]);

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
            onClick={() => {
              setEditing(null);
              setDialogOpen(true);
            }}
          >
            <Plus className="size-4" />
            Add expense
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-[240px_1fr]">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Spent this month
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold tracking-tight">
              {activeCurrency} {monthTotal.toFixed(2)}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {monthExpenses.length} transaction{monthExpenses.length === 1 ? "" : "s"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">By category</CardTitle>
          </CardHeader>
          <CardContent>
            <CategoryChart data={categoryData} currency={activeCurrency} />
          </CardContent>
        </Card>
      </div>

      {expenses.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border py-20 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Wallet className="size-6" />
          </span>
          <p className="text-sm text-muted-foreground">No expenses yet — log your first one.</p>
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
      />
    </div>
  );
}
