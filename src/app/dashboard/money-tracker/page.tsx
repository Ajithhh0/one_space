import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { ensureDefaultCategories } from "@/actions/categories";
import { MoneyTrackerView } from "@/components/money-tracker/money-tracker-view";

export default async function MoneyTrackerPage() {
  const userId = await requireUserId();
  await ensureDefaultCategories();

  const [expenseRows, bankAccountRows, creditCardRows, loanRows, categoryRows, user] =
    await Promise.all([
      prisma.expense.findMany({
        where: { userId },
        orderBy: { date: "desc" },
        include: {
          category: { select: { id: true, name: true } },
          bankAccount: { select: { id: true, name: true } },
          creditCard: { select: { id: true, name: true } },
        },
      }),
      prisma.bankAccount.findMany({ where: { userId }, orderBy: { createdAt: "asc" } }),
      prisma.creditCard.findMany({
        where: { userId },
        orderBy: { createdAt: "asc" },
        include: { emis: { orderBy: { createdAt: "asc" } } },
      }),
      prisma.loan.findMany({ where: { userId }, orderBy: { createdAt: "asc" } }),
      prisma.category.findMany({ where: { userId }, orderBy: { name: "asc" } }),
      prisma.user.findUniqueOrThrow({
        where: { id: userId },
        select: { currency: true, cashBalance: true },
      }),
    ]);

  const expenses = expenseRows.map((e) => ({ ...e, amount: Number(e.amount) }));
  const bankAccounts = bankAccountRows.map((a) => ({ ...a, balance: Number(a.balance) }));
  const creditCards = creditCardRows.map((c) => ({
    ...c,
    creditLimit: c.creditLimit === null ? null : Number(c.creditLimit),
    availableCredit: c.availableCredit === null ? null : Number(c.availableCredit),
    emis: c.emis.map((emi) => ({
      ...emi,
      purchaseAmount: emi.purchaseAmount === null ? null : Number(emi.purchaseAmount),
      monthlyAmount: Number(emi.monthlyAmount),
    })),
  }));
  const loans = loanRows.map((l) => ({
    ...l,
    principal: Number(l.principal),
    emiAmount: Number(l.emiAmount),
    totalPaid: Number(l.totalPaid),
  }));
  const categories = categoryRows.map((c) => ({
    ...c,
    budget: c.budget === null ? null : Number(c.budget),
  }));

  return (
    <MoneyTrackerView
      expenses={expenses}
      defaultCurrency={user.currency}
      cashBalance={Number(user.cashBalance)}
      bankAccounts={bankAccounts}
      creditCards={creditCards}
      loans={loans}
      categories={categories}
    />
  );
}
