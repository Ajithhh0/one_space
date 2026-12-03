"use server";

import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/prisma";
import { Prisma } from "@/generated/prisma/client";
import { requireUserId } from "@/lib/session";
import { defaultExpenseCategories, defaultIncomeCategories } from "@/lib/default-categories";
import {
  categorySchema,
  renameCategorySchema,
  type CategoryInput,
  type RenameCategoryInput,
} from "@/lib/validations/category";

const PATH = "/dashboard/money-tracker";

const select = { id: true, name: true, type: true, loanId: true, creditCardId: true } as const;

function isDuplicateNameError(err: unknown) {
  return err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002";
}

/** Seeds the standard category list for a user who doesn't have any yet. Safe to call on every page load. */
export async function ensureDefaultCategories(userId: string) {
  const count = await prisma.category.count({ where: { userId } });
  if (count > 0) return;

  await prisma.category.createMany({
    data: [
      ...defaultExpenseCategories.map((name) => ({ userId, type: "EXPENSE" as const, name })),
      ...defaultIncomeCategories.map((name) => ({ userId, type: "INCOME" as const, name })),
    ],
  });
}

export async function createCategory(input: CategoryInput) {
  const userId = await requireUserId();
  const data = categorySchema.parse(input);

  try {
    const category = await prisma.category.create({ data: { ...data, userId }, select });
    revalidatePath(PATH);
    return category;
  } catch (err) {
    if (isDuplicateNameError(err)) throw new Error(`"${data.name}" already exists`);
    throw err;
  }
}

export async function renameCategory(id: string, input: RenameCategoryInput) {
  const userId = await requireUserId();
  const data = renameCategorySchema.parse(input);

  const existing = await prisma.category.findFirst({ where: { id, userId } });
  if (!existing) throw new Error("Category not found");
  if (existing.loanId || existing.creditCardId) {
    throw new Error("Rename this from its Loan or Credit Card tab instead");
  }

  try {
    const category = await prisma.category.update({ where: { id, userId }, data, select });
    revalidatePath(PATH);
    return category;
  } catch (err) {
    if (isDuplicateNameError(err)) throw new Error(`"${data.name}" already exists`);
    throw err;
  }
}

export async function deleteCategory(id: string) {
  const userId = await requireUserId();

  const existing = await prisma.category.findFirst({ where: { id, userId } });
  if (!existing) return;
  if (existing.loanId || existing.creditCardId) {
    throw new Error("Remove this from its Loan or Credit Card tab instead");
  }

  await prisma.category.delete({ where: { id, userId } });
  revalidatePath(PATH);
}
