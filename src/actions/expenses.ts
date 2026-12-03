"use server";

import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { expenseSchema, type ExpenseInput, type PaymentSource } from "@/lib/validations/expense";

const PATH = "/dashboard/money-tracker";

const include = {
  category: { select: { id: true, name: true } },
  bankAccount: { select: { id: true, name: true } },
  creditCard: { select: { id: true, name: true } },
} as const;

type Tx = Parameters<Parameters<typeof prisma.$transaction>[0]>[0];

type BalanceAffecting = {
  type: "EXPENSE" | "INCOME";
  amount: unknown;
  paymentSource: PaymentSource;
  bankAccountId: string | null;
};

/** What a single balance-affecting operation changed, for the client to sync without a refetch. */
type BalanceDelta = { cashBalance?: number; bankAccount?: { id: string; balance: number } };

export type BalanceSync = {
  cashBalance?: number;
  bankAccounts: { id: string; balance: number }[];
};

function serialize<T extends { amount: unknown }>(expense: T) {
  return { ...expense, amount: Number(expense.amount) };
}

/** Only one of bankAccountId/creditCardId is kept, based on paymentSource. */
function normalize(data: ExpenseInput) {
  const { bankAccountId, creditCardId, ...rest } = data;
  return {
    ...rest,
    bankAccountId: data.paymentSource === "BANK_ACCOUNT" ? (bankAccountId ?? null) : null,
    creditCardId: data.paymentSource === "CREDIT_CARD" ? (creditCardId ?? null) : null,
  };
}

/**
 * Moves cash/bank account balances to reflect a transaction. Credit cards
 * don't carry a tracked balance (see money-tracker decisions), so expenses
 * paid by card never touch anything here. `sign` is 1 to apply a
 * transaction's effect, -1 to reverse it (e.g. before re-applying an edit).
 */
async function applyBalanceEffect(
  tx: Tx,
  expense: BalanceAffecting,
  userId: string,
  sign: 1 | -1,
): Promise<BalanceDelta> {
  const magnitude = Number(expense.amount);
  const delta = sign * (expense.type === "INCOME" ? magnitude : -magnitude);
  if (delta === 0) return {};

  if (expense.paymentSource === "CASH") {
    const user = await tx.user.findUniqueOrThrow({
      where: { id: userId },
      select: { cashBalance: true },
    });
    const updated = await tx.user.update({
      where: { id: userId },
      data: { cashBalance: Number(user.cashBalance) + delta },
      select: { cashBalance: true },
    });
    return { cashBalance: Number(updated.cashBalance) };
  }

  if (expense.paymentSource === "BANK_ACCOUNT" && expense.bankAccountId) {
    const account = await tx.bankAccount.findUnique({ where: { id: expense.bankAccountId } });
    if (!account) return {};
    const updated = await tx.bankAccount.update({
      where: { id: expense.bankAccountId },
      data: { balance: Number(account.balance) + delta },
    });
    return { bankAccount: { id: updated.id, balance: Number(updated.balance) } };
  }

  return {};
}

/** Later deltas win when they touch the same account — they ran after the earlier ones. */
function mergeBalanceDeltas(...deltas: BalanceDelta[]): BalanceSync {
  let cashBalance: number | undefined;
  const bankAccounts = new Map<string, number>();
  for (const d of deltas) {
    if (d.cashBalance !== undefined) cashBalance = d.cashBalance;
    if (d.bankAccount) bankAccounts.set(d.bankAccount.id, d.bankAccount.balance);
  }
  return { cashBalance, bankAccounts: Array.from(bankAccounts, ([id, balance]) => ({ id, balance })) };
}

export async function createExpense(input: ExpenseInput) {
  const userId = await requireUserId();
  const data = normalize(expenseSchema.parse(input));

  const { expense, balanceSync } = await prisma.$transaction(async (tx) => {
    const created = await tx.expense.create({ data: { ...data, userId }, include });
    const delta = await applyBalanceEffect(tx, created, userId, 1);
    return { expense: created, balanceSync: mergeBalanceDeltas(delta) };
  });
  revalidatePath(PATH);
  return { expense: serialize(expense), balanceSync };
}

export async function updateExpense(id: string, input: ExpenseInput) {
  const userId = await requireUserId();
  const data = normalize(expenseSchema.parse(input));

  const { expense, balanceSync } = await prisma.$transaction(async (tx) => {
    const existing = await tx.expense.findFirst({ where: { id, userId } });
    if (!existing) throw new Error("Expense not found");

    const reverted = await applyBalanceEffect(tx, existing, userId, -1);
    const updated = await tx.expense.update({ where: { id, userId }, data, include });
    const applied = await applyBalanceEffect(tx, updated, userId, 1);
    return { expense: updated, balanceSync: mergeBalanceDeltas(reverted, applied) };
  });
  revalidatePath(PATH);
  return { expense: serialize(expense), balanceSync };
}

export async function deleteExpense(id: string) {
  const userId = await requireUserId();

  const balanceSync = await prisma.$transaction(async (tx) => {
    const existing = await tx.expense.findFirst({ where: { id, userId } });
    if (!existing) return mergeBalanceDeltas();

    await tx.expense.delete({ where: { id, userId } });
    const reverted = await applyBalanceEffect(tx, existing, userId, -1);
    return mergeBalanceDeltas(reverted);
  });
  revalidatePath(PATH);
  return balanceSync;
}
