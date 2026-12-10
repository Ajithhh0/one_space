"use client";

import { useState } from "react";
import { CreditCard as CreditCardIcon, HandCoins, Landmark, Tag, Wallet } from "lucide-react";

import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ExpensesView } from "@/components/expenses/expenses-view";
import type { ExpenseDialogExpense } from "@/components/expenses/expense-dialog";
import type { BalanceSync } from "@/actions/expenses";
import { BankAccountsView } from "@/components/bank-accounts/bank-accounts-view";
import type { BankAccountRow } from "@/components/bank-accounts/bank-accounts-view";
import { CreditCardsView } from "@/components/credit-cards/credit-cards-view";
import type { CreditCardRow } from "@/components/credit-cards/credit-cards-view";
import { LoansView } from "@/components/loans/loans-view";
import type { LoanRow } from "@/components/loans/loans-view";
import { CategoriesView } from "@/components/categories/categories-view";
import type { CategoryRow } from "@/components/categories/categories-view";

const sections = ["overview", "bank-accounts", "credit-cards", "loans", "categories"] as const;
type Section = (typeof sections)[number];

const sectionConfig: Record<Section, { label: string; icon: typeof Wallet }> = {
  overview: { label: "Overview", icon: Wallet },
  "bank-accounts": { label: "Bank Accounts", icon: Landmark },
  "credit-cards": { label: "Credit Cards", icon: CreditCardIcon },
  loans: { label: "Loans", icon: HandCoins },
  categories: { label: "Categories", icon: Tag },
};

export function MoneyTrackerView({
  expenses: initialExpenses,
  defaultCurrency,
  cashBalance: initialCashBalance,
  bankAccounts: initialBankAccounts,
  creditCards: initialCreditCards,
  loans: initialLoans,
  categories: initialCategories,
}: {
  expenses: ExpenseDialogExpense[];
  defaultCurrency: string;
  cashBalance: number;
  bankAccounts: BankAccountRow[];
  creditCards: CreditCardRow[];
  loans: LoanRow[];
  categories: CategoryRow[];
}) {
  const [section, setSection] = useState<Section>("overview");
  const [expenses, setExpenses] = useState(initialExpenses);
  const [bankAccounts, setBankAccounts] = useState(initialBankAccounts);
  const [cashBalance, setCashBalance] = useState(initialCashBalance);
  const [categories, setCategories] = useState(initialCategories);
  const [creditCards, setCreditCards] = useState(initialCreditCards);
  const [loans, setLoans] = useState(initialLoans);

  function handleBalanceSync(sync: BalanceSync) {
    if (sync.cashBalance !== undefined) setCashBalance(sync.cashBalance);
    if (sync.bankAccounts.length > 0) {
      setBankAccounts((prev) =>
        prev.map((a) => {
          const match = sync.bankAccounts.find((b) => b.id === a.id);
          return match ? { ...a, balance: match.balance } : a;
        }),
      );
    }
    if (sync.loans.length > 0) {
      setLoans((prev) =>
        prev.map((l) => {
          const match = sync.loans.find((s) => s.id === l.id);
          return match ? { ...l, totalPaid: match.totalPaid, monthsRemaining: match.monthsRemaining } : l;
        }),
      );
    }
    if (sync.creditCardEmis.length > 0 || sync.creditCards.length > 0) {
      setCreditCards((prev) =>
        prev.map((card) => {
          const cardMatch = sync.creditCards.find((c) => c.id === card.id);
          return {
            ...card,
            availableCredit: cardMatch ? cardMatch.availableCredit : card.availableCredit,
            emis: card.emis.map((emi) => {
              const emiMatch = sync.creditCardEmis.find((s) => s.id === emi.id);
              return emiMatch
                ? { ...emi, monthsRemaining: emiMatch.monthsRemaining, lastEmiMonth: emiMatch.lastEmiMonth }
                : emi;
            }),
          };
        }),
      );
    }
  }

  function handleCategoryCreated(category: CategoryRow) {
    setCategories((prev) => {
      const exists = prev.some((c) => c.id === category.id);
      return exists ? prev.map((c) => (c.id === category.id ? category : c)) : [...prev, category];
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Money Tracker</h2>
        <p className="text-muted-foreground">
          Transactions, accounts, cards and loans — all in one place.
        </p>
      </div>

      <Tabs value={section} onValueChange={(value) => value && setSection(value as Section)}>
        <TabsList>
          {sections.map((s) => {
            const Icon = sectionConfig[s].icon;
            return (
              <TabsTrigger key={s} value={s} className="gap-1.5">
                <Icon className="size-4" />
                {sectionConfig[s].label}
              </TabsTrigger>
            );
          })}
        </TabsList>
      </Tabs>

      {section === "overview" && (
        <ExpensesView
          expenses={expenses}
          onExpensesChange={setExpenses}
          defaultCurrency={defaultCurrency}
          bankAccounts={bankAccounts.map((a) => ({ id: a.id, name: a.name }))}
          creditCards={creditCards.map((c) => ({ id: c.id, name: c.name, emis: c.emis }))}
          categories={categories}
          onCategoryCreated={handleCategoryCreated}
          onBalanceSync={handleBalanceSync}
        />
      )}
      {section === "bank-accounts" && (
        <BankAccountsView
          accounts={bankAccounts}
          onAccountsChange={setBankAccounts}
          cashBalance={cashBalance}
          onCashBalanceChange={setCashBalance}
          defaultCurrency={defaultCurrency}
        />
      )}
      {section === "credit-cards" && (
        <CreditCardsView
          cards={creditCards}
          onCardsChange={setCreditCards}
          defaultCurrency={defaultCurrency}
        />
      )}
      {section === "loans" && (
        <LoansView loans={loans} onLoansChange={setLoans} defaultCurrency={defaultCurrency} />
      )}
      {section === "categories" && (
        <CategoriesView
          categories={categories}
          transactions={expenses}
          defaultCurrency={defaultCurrency}
          onCategoriesChange={setCategories}
        />
      )}
    </div>
  );
}
