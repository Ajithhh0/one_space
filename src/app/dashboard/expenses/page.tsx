import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { ExpensesView } from "@/components/expenses/expenses-view";

export default async function ExpensesPage() {
  const userId = await requireUserId();

  const [rows, user] = await Promise.all([
    prisma.expense.findMany({
      where: { userId },
      orderBy: { date: "desc" },
    }),
    prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { currency: true } }),
  ]);

  const expenses = rows.map((e) => ({ ...e, amount: Number(e.amount) }));

  return <ExpensesView expenses={expenses} defaultCurrency={user.currency} />;
}
