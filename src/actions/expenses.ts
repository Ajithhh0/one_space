"use server";

import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { expenseSchema, type ExpenseInput } from "@/lib/validations/expense";

export async function createExpense(input: ExpenseInput) {
  const userId = await requireUserId();
  const data = expenseSchema.parse(input);

  const expense = await prisma.expense.create({ data: { ...data, userId } });
  revalidatePath("/dashboard/expenses");
  return { ...expense, amount: Number(expense.amount) };
}

export async function updateExpense(id: string, input: ExpenseInput) {
  const userId = await requireUserId();
  const data = expenseSchema.parse(input);

  const expense = await prisma.expense.update({ where: { id, userId }, data });
  revalidatePath("/dashboard/expenses");
  return { ...expense, amount: Number(expense.amount) };
}

export async function deleteExpense(id: string) {
  const userId = await requireUserId();
  await prisma.expense.delete({ where: { id, userId } });
  revalidatePath("/dashboard/expenses");
}
