import Link from "next/link";
import { CheckSquare, NotebookPen, TrendingUp, Wallet } from "lucide-react";

import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function DashboardOverviewPage() {
  const userId = await requireUserId();

  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: { currency: true },
  });

  const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1);

  const [noteCount, openTodoCount, monthExpenseTotal, monthIncomeTotal] = await Promise.all([
    prisma.note.count({ where: { userId } }),
    prisma.todo.count({ where: { userId, completed: false } }),
    prisma.expense.aggregate({
      _sum: { amount: true },
      where: { userId, type: "EXPENSE", currency: user.currency, date: { gte: monthStart } },
    }),
    prisma.expense.aggregate({
      _sum: { amount: true },
      where: { userId, type: "INCOME", currency: user.currency, date: { gte: monthStart } },
    }),
  ]);

  const stats = [
    {
      label: "Notes",
      value: noteCount,
      href: "/dashboard/notes",
      icon: NotebookPen,
    },
    {
      label: "Open to-dos",
      value: openTodoCount,
      href: "/dashboard/todos",
      icon: CheckSquare,
    },
    {
      label: "Income this month",
      value: `${user.currency} ${Number(monthIncomeTotal._sum.amount ?? 0).toFixed(2)}`,
      href: "/dashboard/money-tracker",
      icon: TrendingUp,
    },
    {
      label: "Spent this month",
      value: `${user.currency} ${Number(monthExpenseTotal._sum.amount ?? 0).toFixed(2)}`,
      href: "/dashboard/money-tracker",
      icon: Wallet,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Welcome back</h2>
        <p className="text-muted-foreground">Here&apos;s what&apos;s going on across your space.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Link key={stat.label} href={stat.href} className="group block">
            <Card className="hover:-translate-y-1 hover:border-primary/40 hover:shadow-xl">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {stat.label}
                </CardTitle>
                <span className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3">
                  <stat.icon className="size-4" />
                </span>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold tracking-tight">{stat.value}</p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
