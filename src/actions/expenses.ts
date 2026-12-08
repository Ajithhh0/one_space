"use server";

import { revalidatePath } from "next/cache";
import { isSameMonth, startOfMonth } from "date-fns";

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
type BalanceDelta = {
  cashBalance?: number;
  bankAccount?: { id: string; balance: number };
  loan?: { id: string; totalPaid: number; monthsRemaining: number };
};

export type BalanceSync = {
  cashBalance?: number;
  bankAccounts: { id: string; balance: number }[];
  loans: { id: string; totalPaid: number; monthsRemaining: number }[];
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
    const updated = await tx.user.update({
      where: { id: userId },
      data: { cashBalance: { increment: delta } },
      select: { cashBalance: true },
    });
    return { cashBalance: Number(updated.cashBalance) };
  }

  if (expense.paymentSource === "BANK_ACCOUNT" && expense.bankAccountId) {
    const updated = await tx.bankAccount.update({
      where: { id: expense.bankAccountId, userId },
      data: { balance: { increment: delta } },
    });
    return { bankAccount: { id: updated.id, balance: Number(updated.balance) } };
  }

  return {};
}

type LoanAffecting = {
  type: "EXPENSE" | "INCOME";
  amount: unknown;
  categoryId: string | null;
  date: Date;
  loanEmiCounted: boolean;
};

/**
 * Keeps a loan's `totalPaid`/`monthsRemaining` in sync with expenses logged
 * against its auto-synced "Loan: X" category. Every matching expense adds
 * its amount to `totalPaid`; only the first one in a given calendar month
 * also counts toward `monthsRemaining` — a second payment the same month
 * still adds to the total but doesn't advance the tenure again.
 *
 * `sign` is 1 to apply a transaction's effect, -1 to reverse it (before
 * re-applying an edit, or on delete), using the expense's own stored
 * `loanEmiCounted` flag so the reversal is exact rather than re-derived.
 * `counted` in the result is the `loanEmiCounted` value the caller should
 * persist on the expense row when applying (sign 1); meaningless when
 * reversing. `delta` carries the loan's new totals for the client to sync
 * without a refetch, same as a bank balance change.
 *
 * Known limitation: reversing a counted expense resets `lastEmiMonth` to
 * null rather than checking for another same-month payment to promote —
 * two payments to the same loan in one month, with the first (counted) one
 * later deleted, will under-count that month until a new payment is logged.
 */
async function applyLoanEffect(
  tx: Tx,
  expense: LoanAffecting,
  userId: string,
  sign: 1 | -1,
): Promise<{ delta: BalanceDelta; counted: boolean }> {
  if (expense.type !== "EXPENSE" || !expense.categoryId) return { delta: {}, counted: false };

  const category = await tx.category.findUnique({
    where: { id: expense.categoryId, userId },
    select: { loanId: true },
  });
  if (!category?.loanId) return { delta: {}, counted: false };

  const loan = await tx.loan.findUnique({ where: { id: category.loanId, userId } });
  if (!loan) return { delta: {}, counted: false };

  const amount = Number(expense.amount);

  if (sign === 1) {
    const isFirstThisMonth = !loan.lastEmiMonth || !isSameMonth(loan.lastEmiMonth, expense.date);
    const updated = await tx.loan.update({
      where: { id: loan.id },
      data: {
        totalPaid: { increment: amount },
        monthsRemaining: isFirstThisMonth
          ? Math.max(0, loan.monthsRemaining - 1)
          : loan.monthsRemaining,
        lastEmiMonth: isFirstThisMonth ? startOfMonth(expense.date) : loan.lastEmiMonth,
      },
    });
    return {
      delta: {
        loan: {
          id: updated.id,
          totalPaid: Number(updated.totalPaid),
          monthsRemaining: updated.monthsRemaining,
        },
      },
      counted: isFirstThisMonth,
    };
  }

  const updated = await tx.loan.update({
    where: { id: loan.id },
    data: {
      totalPaid: { decrement: amount },
      monthsRemaining: expense.loanEmiCounted
        ? Math.min(loan.totalMonths, loan.monthsRemaining + 1)
        : loan.monthsRemaining,
      lastEmiMonth: expense.loanEmiCounted ? null : loan.lastEmiMonth,
    },
  });
  return {
    delta: {
      loan: {
        id: updated.id,
        totalPaid: Number(updated.totalPaid),
        monthsRemaining: updated.monthsRemaining,
      },
    },
    counted: false,
  };
}

/** Later deltas win when they touch the same account/loan — they ran after the earlier ones. */
function mergeBalanceDeltas(...deltas: BalanceDelta[]): BalanceSync {
  let cashBalance: number | undefined;
  const bankAccounts = new Map<string, number>();
  const loans = new Map<string, { totalPaid: number; monthsRemaining: number }>();
  for (const d of deltas) {
    if (d.cashBalance !== undefined) cashBalance = d.cashBalance;
    if (d.bankAccount) bankAccounts.set(d.bankAccount.id, d.bankAccount.balance);
    if (d.loan) loans.set(d.loan.id, { totalPaid: d.loan.totalPaid, monthsRemaining: d.loan.monthsRemaining });
  }
  return {
    cashBalance,
    bankAccounts: Array.from(bankAccounts, ([id, balance]) => ({ id, balance })),
    loans: Array.from(loans, ([id, l]) => ({ id, ...l })),
  };
}

/**
 * The IDs in `data` only exist as plain strings in `expenseSchema` — nothing
 * about parsing confirms they belong to `userId`. Without this check, a
 * caller could point an expense at another user's category/bank
 * account/credit card and have `applyBalanceEffect`/`applyLoanEffect` mutate
 * that stranger's balance or loan.
 */
async function verifyOwnership(tx: Tx, data: ReturnType<typeof normalize>, userId: string) {
  const category = await tx.category.findFirst({ where: { id: data.categoryId, userId } });
  if (!category) throw new Error("Category not found");

  if (data.bankAccountId) {
    const account = await tx.bankAccount.findFirst({ where: { id: data.bankAccountId, userId } });
    if (!account) throw new Error("Bank account not found");
  }

  if (data.creditCardId) {
    const card = await tx.creditCard.findFirst({ where: { id: data.creditCardId, userId } });
    if (!card) throw new Error("Credit card not found");
  }
}

export async function createExpense(input: ExpenseInput) {
  const userId = await requireUserId();
  const data = normalize(expenseSchema.parse(input));

  const { expense, balanceSync } = await prisma.$transaction(async (tx) => {
    await verifyOwnership(tx, data, userId);
    const created = await tx.expense.create({ data: { ...data, userId }, include });
    const delta = await applyBalanceEffect(tx, created, userId, 1);
    const loan = await applyLoanEffect(tx, created, userId, 1);
    const final = loan.counted
      ? await tx.expense.update({
          where: { id: created.id },
          data: { loanEmiCounted: true },
          include,
        })
      : created;
    return { expense: final, balanceSync: mergeBalanceDeltas(delta, loan.delta) };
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

    await verifyOwnership(tx, data, userId);

    const reverted = await applyBalanceEffect(tx, existing, userId, -1);
    const revertedLoan = await applyLoanEffect(tx, existing, userId, -1);

    const updated = await tx.expense.update({ where: { id, userId }, data, include });
    const applied = await applyBalanceEffect(tx, updated, userId, 1);
    const appliedLoan = await applyLoanEffect(tx, updated, userId, 1);
    const final =
      appliedLoan.counted !== updated.loanEmiCounted
        ? await tx.expense.update({
            where: { id, userId },
            data: { loanEmiCounted: appliedLoan.counted },
            include,
          })
        : updated;

    return {
      expense: final,
      balanceSync: mergeBalanceDeltas(reverted, revertedLoan.delta, applied, appliedLoan.delta),
    };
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
    const revertedLoan = await applyLoanEffect(tx, existing, userId, -1);
    return mergeBalanceDeltas(reverted, revertedLoan.delta);
  });
  revalidatePath(PATH);
  return balanceSync;
}
