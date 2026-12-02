"use server";

import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { expenseSchema, type ExpenseInput } from "@/lib/validations/expense";

const PATH = "/dashboard/money-tracker";

const include = {
  bankAccount: { select: { id: true, name: true } },
  creditCard: { select: { id: true, name: true } },
} as const;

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

export async function createExpense(input: ExpenseInput) {
  const userId = await requireUserId();
  const data = normalize(expenseSchema.parse(input));

  const expense = await prisma.expense.create({ data: { ...data, userId }, include });
  revalidatePath(PATH);
  return serialize(expense);
}

export async function updateExpense(id: string, input: ExpenseInput) {
  const userId = await requireUserId();
  const data = normalize(expenseSchema.parse(input));

  const expense = await prisma.expense.update({ where: { id, userId }, data, include });
  revalidatePath(PATH);
  return serialize(expense);
}

export async function deleteExpense(id: string) {
  const userId = await requireUserId();
  await prisma.expense.delete({ where: { id, userId } });
  revalidatePath(PATH);
}
