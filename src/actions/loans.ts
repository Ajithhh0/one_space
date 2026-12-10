"use server";

import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { isDuplicateError, isNotFoundError } from "@/lib/prisma-errors";
import { loanCategoryPrefix } from "@/lib/default-categories";
import { loanSchema, type LoanInput } from "@/lib/validations/loan";

const PATH = "/dashboard/money-tracker";

function serialize<T extends { principal: unknown; emiAmount: unknown; totalPaid: unknown }>(
  loan: T,
) {
  return {
    ...loan,
    principal: Number(loan.principal),
    emiAmount: Number(loan.emiAmount),
    totalPaid: Number(loan.totalPaid),
  };
}

export async function createLoan(input: LoanInput) {
  const userId = await requireUserId();
  const data = loanSchema.parse(input);

  try {
    const loan = await prisma.$transaction(async (tx) => {
      const created = await tx.loan.create({ data: { ...data, userId } });
      const name = `${loanCategoryPrefix}${created.name}`;

      // A brand-new loan can never legitimately have a category already
      // waiting for it — if one exists by this derived name, it's some
      // unrelated category the user made themselves (possibly with real
      // expense history), not ours to silently take over.
      const existingCategory = await tx.category.findUnique({
        where: { userId_type_name: { userId, type: "EXPENSE", name } },
      });
      if (existingCategory) {
        throw new Error(`A category named "${name}" already exists — rename it first`);
      }

      await tx.category.create({ data: { userId, type: "EXPENSE", name, loanId: created.id } });
      return created;
    });
    revalidatePath(PATH);
    return serialize(loan);
  } catch (err) {
    if (isDuplicateError(err)) throw new Error(`"${data.name}" already exists`);
    throw err;
  }
}

export async function updateLoan(id: string, input: LoanInput) {
  const userId = await requireUserId();
  const data = loanSchema.parse(input);

  try {
    const loan = await prisma.$transaction(async (tx) => {
      const updated = await tx.loan.update({ where: { id, userId }, data });
      await tx.category.updateMany({
        where: { loanId: id },
        data: { name: `${loanCategoryPrefix}${updated.name}` },
      });
      return updated;
    });
    revalidatePath(PATH);
    return serialize(loan);
  } catch (err) {
    if (isNotFoundError(err)) throw new Error("Loan not found");
    if (isDuplicateError(err)) throw new Error(`"${data.name}" already exists`);
    throw err;
  }
}

export async function deleteLoan(id: string) {
  const userId = await requireUserId();
  try {
    await prisma.loan.delete({ where: { id, userId } });
    revalidatePath(PATH);
  } catch (err) {
    if (isNotFoundError(err)) throw new Error("Loan not found");
    throw err;
  }
}
