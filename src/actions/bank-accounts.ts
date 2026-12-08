"use server";

import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/prisma";
import { Prisma } from "@/generated/prisma/client";
import { requireUserId } from "@/lib/session";
import { bankAccountSchema, type BankAccountInput } from "@/lib/validations/bank-account";

const PATH = "/dashboard/money-tracker";

function isNotFoundError(err: unknown) {
  return err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2025";
}

function serialize<T extends { balance: unknown }>(account: T) {
  return { ...account, balance: Number(account.balance) };
}

export async function createBankAccount(input: BankAccountInput) {
  const userId = await requireUserId();
  const data = bankAccountSchema.parse(input);

  const account = await prisma.bankAccount.create({ data: { ...data, userId } });
  revalidatePath(PATH);
  return serialize(account);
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
