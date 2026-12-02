"use server";

import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { loanSchema, type LoanInput } from "@/lib/validations/loan";

const PATH = "/dashboard/money-tracker";

function serialize<T extends { principal: unknown; emiAmount: unknown }>(loan: T) {
  return { ...loan, principal: Number(loan.principal), emiAmount: Number(loan.emiAmount) };
}

export async function createLoan(input: LoanInput) {
  const userId = await requireUserId();
  const data = loanSchema.parse(input);

  const loan = await prisma.loan.create({ data: { ...data, userId } });
  revalidatePath(PATH);
  return serialize(loan);
}

export async function updateLoan(id: string, input: LoanInput) {
  const userId = await requireUserId();
  const data = loanSchema.parse(input);

  const loan = await prisma.loan.update({ where: { id, userId }, data });
  revalidatePath(PATH);
  return serialize(loan);
}

export async function deleteLoan(id: string) {
  const userId = await requireUserId();
  await prisma.loan.delete({ where: { id, userId } });
  revalidatePath(PATH);
}
