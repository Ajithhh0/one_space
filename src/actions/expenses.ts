"use server";

import { revalidatePath } from "next/cache";
import { endOfMonth, isSameMonth, startOfMonth } from "date-fns";

import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { isNotFoundError } from "@/lib/prisma-errors";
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
  creditCardEmis?: { id: string; monthsRemaining: number; lastEmiMonth: Date | null }[];
  creditCards?: { id: string; availableCredit: number | null }[];
};

export type BalanceSync = {
  cashBalance?: number;
  bankAccounts: { id: string; balance: number }[];
  loans: { id: string; totalPaid: number; monthsRemaining: number }[];
  creditCardEmis: { id: string; monthsRemaining: number; lastEmiMonth: Date | null }[];
  creditCards: { id: string; availableCredit: number | null }[];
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

type CreditCardBalanceAffecting = {
  type: "EXPENSE" | "INCOME";
  amount: unknown;
  paymentSource: PaymentSource;
  creditCardId: string | null;
  categoryId: string | null;
};

/**
 * Keeps each tracked credit card's `availableCredit` (only tracked when a
 * `creditLimit` is set — untracked cards are skipped entirely) in sync with
 * two independent triggers on an EXPENSE row: paying *with* the card
 * (`paymentSource: "CREDIT_CARD"`) decreases it by the amount; paying the
 * card's bill (an expense against its auto-synced "Card bill: X" category)
 * increases it back. `sign` is 1 to apply, -1 to reverse. Income can't be
 * paid into or via a card (enforced by `expenseSchema`), so only EXPENSE
 * rows participate.
 */
async function applyCreditCardBalanceEffect(
  tx: Tx,
  expense: CreditCardBalanceAffecting,
  userId: string,
  sign: 1 | -1,
): Promise<BalanceDelta> {
  if (expense.type !== "EXPENSE") return {};
  const amount = Number(expense.amount);

  const netDeltaByCard = new Map<string, number>();
  if (expense.paymentSource === "CREDIT_CARD" && expense.creditCardId) {
    netDeltaByCard.set(expense.creditCardId, -sign * amount);
  }
  if (expense.categoryId) {
    const category = await tx.category.findFirst({
      where: { id: expense.categoryId, userId },
      select: { creditCardId: true },
    });
    if (category?.creditCardId) {
      const current = netDeltaByCard.get(category.creditCardId) ?? 0;
      netDeltaByCard.set(category.creditCardId, current + sign * amount);
    }
  }

  const deltas: { id: string; availableCredit: number | null }[] = [];
  for (const [cardId, netDelta] of netDeltaByCard) {
    if (netDelta === 0) continue;
    const card = await tx.creditCard.findFirst({
      where: { id: cardId, userId },
      select: { availableCredit: true },
    });
    if (!card || card.availableCredit === null) continue; // not tracked
    const updated = await tx.creditCard.update({
      where: { id: cardId, userId },
      data: { availableCredit: { increment: netDelta } },
    });
    deltas.push({ id: updated.id, availableCredit: Number(updated.availableCredit) });
  }

  return deltas.length > 0 ? { creditCards: deltas } : {};
}

type LoanAffecting = {
  id: string;
  type: "EXPENSE" | "INCOME";
  amount: unknown;
  categoryId: string | null;
  date: Date;
  loanEmiCounted: boolean;
};

function loanDelta(updated: { id: string; totalPaid: unknown; monthsRemaining: number }): BalanceDelta {
  return {
    loan: { id: updated.id, totalPaid: Number(updated.totalPaid), monthsRemaining: updated.monthsRemaining },
  };
}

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
 * Two correctness details that used to be bugs:
 *  - Reversing a counted expense first checks for another expense still on
 *    record in the same calendar month and, if found, promotes *that* one
 *    to counted instead of giving the month's credit back — otherwise a
 *    loan paid twice in one month would permanently lose that month's
 *    credit the moment either payment was edited or deleted.
 *  - The "is this the first payment this month" decision and the write that
 *    acts on it happen as one atomic compare-and-swap (the update's `where`
 *    re-checks `lastEmiMonth` against the value just read), so two
 *    concurrent payments to the same loan in the same month can't both
 *    believe they were first.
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
    let updated;
    try {
      updated = await tx.loan.update({
        where: { id: loan.id, lastEmiMonth: loan.lastEmiMonth },
        data: {
          totalPaid: { increment: amount },
          monthsRemaining: isFirstThisMonth
            ? Math.max(0, loan.monthsRemaining - 1)
            : loan.monthsRemaining,
          lastEmiMonth: isFirstThisMonth ? startOfMonth(expense.date) : loan.lastEmiMonth,
        },
      });
    } catch (err) {
      if (isNotFoundError(err)) {
        throw new Error("This loan's payment tracking was just updated elsewhere — please try again.");
      }
      throw err;
    }
    return { delta: loanDelta(updated), counted: isFirstThisMonth };
  }

  if (expense.loanEmiCounted) {
    const sibling = await tx.expense.findFirst({
      where: {
        id: { not: expense.id },
        userId,
        type: "EXPENSE",
        loanEmiCounted: false,
        date: { gte: startOfMonth(expense.date), lte: endOfMonth(expense.date) },
        category: { loanId: loan.id },
      },
    });

    if (sibling) {
      // Another payment this month is still on record — hand it the
      // month's credit instead of giving the credit back.
      await tx.expense.update({ where: { id: sibling.id }, data: { loanEmiCounted: true } });
      const updated = await tx.loan.update({
        where: { id: loan.id },
        data: { totalPaid: { decrement: amount } },
      });
      return { delta: loanDelta(updated), counted: false };
    }

    // No sibling — only clear `lastEmiMonth` if it still points at the
    // month being reverted; a later month's own credit (set by a payment
    // logged after this one) must not be erased by reverting this one.
    const stillSameMonth = !!loan.lastEmiMonth && isSameMonth(loan.lastEmiMonth, expense.date);
    const updated = await tx.loan.update({
      where: { id: loan.id },
      data: {
        totalPaid: { decrement: amount },
        monthsRemaining: Math.min(loan.totalMonths, loan.monthsRemaining + 1),
        lastEmiMonth: stillSameMonth ? null : loan.lastEmiMonth,
      },
    });
    return { delta: loanDelta(updated), counted: false };
  }

  const updated = await tx.loan.update({
    where: { id: loan.id },
    data: { totalPaid: { decrement: amount } },
  });
  return { delta: loanDelta(updated), counted: false };
}

/** Later deltas win when they touch the same account/loan — they ran after the earlier ones. */
function mergeBalanceDeltas(...deltas: BalanceDelta[]): BalanceSync {
  let cashBalance: number | undefined;
  const bankAccounts = new Map<string, number>();
  const loans = new Map<string, { totalPaid: number; monthsRemaining: number }>();
  const creditCardEmis = new Map<string, { monthsRemaining: number; lastEmiMonth: Date | null }>();
  const creditCards = new Map<string, number | null>();
  for (const d of deltas) {
    if (d.cashBalance !== undefined) cashBalance = d.cashBalance;
    if (d.bankAccount) bankAccounts.set(d.bankAccount.id, d.bankAccount.balance);
    if (d.loan) loans.set(d.loan.id, { totalPaid: d.loan.totalPaid, monthsRemaining: d.loan.monthsRemaining });
    if (d.creditCardEmis) {
      for (const emi of d.creditCardEmis) {
        creditCardEmis.set(emi.id, { monthsRemaining: emi.monthsRemaining, lastEmiMonth: emi.lastEmiMonth });
      }
    }
    if (d.creditCards) {
      for (const card of d.creditCards) creditCards.set(card.id, card.availableCredit);
    }
  }
  return {
    cashBalance,
    bankAccounts: Array.from(bankAccounts, ([id, balance]) => ({ id, balance })),
    loans: Array.from(loans, ([id, l]) => ({ id, ...l })),
    creditCardEmis: Array.from(creditCardEmis, ([id, e]) => ({ id, ...e })),
    creditCards: Array.from(creditCards, ([id, availableCredit]) => ({ id, availableCredit })),
  };
}

type EmiAffecting = {
  id: string;
  type: "EXPENSE" | "INCOME";
  date: Date;
  paidEmiIds: string[];
};

function emiDeltasToBalanceDelta(
  emiDeltas: { id: string; monthsRemaining: number; lastEmiMonth: Date | null }[],
): BalanceDelta {
  return emiDeltas.length > 0 ? { creditCardEmis: emiDeltas } : {};
}

/**
 * Keeps each selected credit card EMI's `monthsRemaining` in sync with a
 * bill-payment expense's user-picked `paidEmiIds` — unlike loans, a card can
 * carry several concurrent EMIs, so which one(s) a given payment covers
 * can't be inferred from the category alone and has to be picked explicitly
 * (see the "which EMIs does this cover?" prompt in the expense dialog).
 * `Expense.paidEmiIds` always stores the user's full selection, whether or
 * not it ended up "holding the credit" for a given month.
 *
 * Only one expense per EMI per calendar month actually advances
 * `monthsRemaining` — the EMI's `lastEmiExpenseId` records which one holds
 * that credit. `sign` is 1 to apply, -1 to reverse (before re-applying an
 * edit, or on delete).
 *
 * Two correctness details:
 *  - Reversing the expense that holds an EMI's credit first looks for
 *    another still-existing expense this month that also selected the same
 *    EMI (`paidEmiIds: { has: emiId }`) and, if found, promotes it to hold
 *    the credit instead of giving the month's credit back — otherwise an
 *    EMI paid via two separate bill payments in one month would permanently
 *    lose that month's credit the moment either payment was edited/deleted.
 *  - The "is this the first payment this month" decision and the write that
 *    acts on it happen as one atomic compare-and-swap, so two concurrent
 *    payments marking the same EMI can't both believe they were first.
 */
async function applyCreditCardEmiEffect(
  tx: Tx,
  expense: EmiAffecting,
  userId: string,
  sign: 1 | -1,
): Promise<BalanceDelta> {
  if (expense.type !== "EXPENSE" || expense.paidEmiIds.length === 0) return {};

  const emiDeltas: { id: string; monthsRemaining: number; lastEmiMonth: Date | null }[] = [];

  for (const emiId of expense.paidEmiIds) {
    const emi = await tx.creditCardEmi.findFirst({ where: { id: emiId, creditCard: { userId } } });
    if (!emi) {
      // Apply: a foreign/stale id slipped through — reject rather than
      // silently ignore. Reverse: the EMI may have since been deleted;
      // nothing left to roll back.
      if (sign === 1) throw new Error("EMI not found");
      continue;
    }

    if (sign === 1) {
      const isFirstThisMonth = !emi.lastEmiMonth || !isSameMonth(emi.lastEmiMonth, expense.date);
      if (!isFirstThisMonth) continue; // selected, but doesn't hold this month's credit

      let updated;
      try {
        updated = await tx.creditCardEmi.update({
          where: { id: emi.id, creditCard: { userId }, lastEmiMonth: emi.lastEmiMonth },
          data: {
            monthsRemaining: Math.max(0, emi.monthsRemaining - 1),
            lastEmiMonth: startOfMonth(expense.date),
            lastEmiExpenseId: expense.id,
          },
        });
      } catch (err) {
        if (isNotFoundError(err)) {
          throw new Error("This EMI's payment tracking was just updated elsewhere — please try again.");
        }
        throw err;
      }
      emiDeltas.push({ id: updated.id, monthsRemaining: updated.monthsRemaining, lastEmiMonth: updated.lastEmiMonth });
      continue;
    }

    if (emi.lastEmiExpenseId !== expense.id) continue; // this expense never held the credit for it

    const sibling = await tx.expense.findFirst({
      where: {
        id: { not: expense.id },
        userId,
        type: "EXPENSE",
        paidEmiIds: { has: emiId },
        date: { gte: startOfMonth(expense.date), lte: endOfMonth(expense.date) },
      },
    });

    if (sibling) {
      const updated = await tx.creditCardEmi.update({
        where: { id: emi.id, creditCard: { userId } },
        data: { lastEmiExpenseId: sibling.id },
      });
      emiDeltas.push({ id: updated.id, monthsRemaining: updated.monthsRemaining, lastEmiMonth: updated.lastEmiMonth });
      continue;
    }

    // No sibling — only clear the credit pointers if they still point at
    // the month/expense being reverted; a later month's own credit must
    // not be erased by reverting this one.
    const stillSameMonth = !!emi.lastEmiMonth && isSameMonth(emi.lastEmiMonth, expense.date);
    const updated = await tx.creditCardEmi.update({
      where: { id: emi.id, creditCard: { userId } },
      data: {
        monthsRemaining: Math.min(emi.totalMonths, emi.monthsRemaining + 1),
        lastEmiMonth: stillSameMonth ? null : emi.lastEmiMonth,
        lastEmiExpenseId: stillSameMonth ? null : emi.lastEmiExpenseId,
      },
    });
    emiDeltas.push({ id: updated.id, monthsRemaining: updated.monthsRemaining, lastEmiMonth: updated.lastEmiMonth });
  }

  return emiDeltasToBalanceDelta(emiDeltas);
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

  if (data.paidEmiIds.length > 0) {
    const ids = [...new Set(data.paidEmiIds)];
    const owned = await tx.creditCardEmi.count({ where: { id: { in: ids }, creditCard: { userId } } });
    if (owned !== ids.length) throw new Error("EMI not found");
  }
}

export async function createExpense(input: ExpenseInput) {
  const userId = await requireUserId();
  const data = normalize(expenseSchema.parse(input));

  const { expense, balanceSync } = await prisma.$transaction(async (tx) => {
    await verifyOwnership(tx, data, userId);
    const created = await tx.expense.create({ data: { ...data, userId }, include });
    const delta = await applyBalanceEffect(tx, created, userId, 1);
    const cardBalance = await applyCreditCardBalanceEffect(tx, created, userId, 1);
    const loan = await applyLoanEffect(tx, created, userId, 1);
    const emis = await applyCreditCardEmiEffect(tx, created, userId, 1);

    const final = loan.counted
      ? await tx.expense.update({ where: { id: created.id }, data: { loanEmiCounted: true }, include })
      : created;
    return {
      expense: final,
      balanceSync: mergeBalanceDeltas(delta, cardBalance, loan.delta, emis),
    };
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
    const revertedCardBalance = await applyCreditCardBalanceEffect(tx, existing, userId, -1);
    const revertedLoan = await applyLoanEffect(tx, existing, userId, -1);
    const revertedEmis = await applyCreditCardEmiEffect(tx, existing, userId, -1);

    const updated = await tx.expense.update({ where: { id, userId }, data, include });
    const applied = await applyBalanceEffect(tx, updated, userId, 1);
    const appliedCardBalance = await applyCreditCardBalanceEffect(tx, updated, userId, 1);
    const appliedLoan = await applyLoanEffect(tx, updated, userId, 1);
    const appliedEmis = await applyCreditCardEmiEffect(tx, updated, userId, 1);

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
      balanceSync: mergeBalanceDeltas(
        reverted,
        revertedCardBalance,
        revertedLoan.delta,
        revertedEmis,
        applied,
        appliedCardBalance,
        appliedLoan.delta,
        appliedEmis,
      ),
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
    const revertedCardBalance = await applyCreditCardBalanceEffect(tx, existing, userId, -1);
    const revertedLoan = await applyLoanEffect(tx, existing, userId, -1);
    const revertedEmis = await applyCreditCardEmiEffect(tx, existing, userId, -1);
    return mergeBalanceDeltas(reverted, revertedCardBalance, revertedLoan.delta, revertedEmis);
  });
  revalidatePath(PATH);
  return balanceSync;
}
