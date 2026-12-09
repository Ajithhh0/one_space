"use server";

import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { isDuplicateError, isNotFoundError } from "@/lib/prisma-errors";
import { bankAccountSchema, type BankAccountInput } from "@/lib/validations/bank-account";

const PATH = "/dashboard/money-tracker";

function serialize<T extends { balance: unknown }>(account: T) {
  return { ...account, balance: Number(account.balance) };
}

export async function createBankAccount(input: BankAccountInput) {
  const userId = await requireUserId();
  const data = bankAccountSchema.parse(input);

  try {
    const account = await prisma.bankAccount.create({ data: { ...data, userId } });
    revalidatePath(PATH);
    return serialize(account);
  } catch (err) {
    if (isDuplicateError(err)) throw new Error(`"${data.name}" already exists`);
    throw err;
  }
}

export async function updateBankAccount(id: string, input: BankAccountInput) {
  const userId = await requireUserId();
  const data = bankAccountSchema.parse(input);

  try {
    const account = await prisma.bankAccount.update({ where: { id, userId }, data });
    revalidatePath(PATH);
    return serialize(account);
  } catch (err) {
    if (isNotFoundError(err)) throw new Error("Account not found");
    if (isDuplicateError(err)) throw new Error(`"${data.name}" already exists`);
    throw err;
  }
}

export async function deleteBankAccount(id: string) {
  const userId = await requireUserId();
  try {
    await prisma.bankAccount.delete({ where: { id, userId } });
    revalidatePath(PATH);
  } catch (err) {
    if (isNotFoundError(err)) throw new Error("Account not found");
    throw err;
  }
}
