"use server";

import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { isDuplicateError, isNotFoundError } from "@/lib/prisma-errors";
import { creditCardBillCategoryPrefix } from "@/lib/default-categories";
import {
  creditCardSchema,
  creditCardEmiSchema,
  type CreditCardInput,
  type CreditCardEmiInput,
} from "@/lib/validations/credit-card";

const PATH = "/dashboard/money-tracker";

function serializeCard<T extends { creditLimit: unknown; availableCredit: unknown }>(card: T) {
  return {
    ...card,
    creditLimit: card.creditLimit === null ? null : Number(card.creditLimit),
    availableCredit: card.availableCredit === null ? null : Number(card.availableCredit),
  };
}

/** `availableCredit` only makes sense alongside a `creditLimit` — null when there isn't one, defaulting to "fully available" when the limit is first set. */
function normalizeCard(data: CreditCardInput) {
  return {
    ...data,
    availableCredit: data.creditLimit == null ? null : data.availableCredit ?? data.creditLimit,
  };
}

function serializeEmi<T extends { purchaseAmount: unknown; monthlyAmount: unknown }>(emi: T) {
  return {
    ...emi,
    purchaseAmount: emi.purchaseAmount === null ? null : Number(emi.purchaseAmount),
    monthlyAmount: Number(emi.monthlyAmount),
  };
}

export async function createCreditCard(input: CreditCardInput) {
  const userId = await requireUserId();
  const data = normalizeCard(creditCardSchema.parse(input));

  try {
    const card = await prisma.$transaction(async (tx) => {
      const created = await tx.creditCard.create({ data: { ...data, userId }, include: { emis: true } });
      const name = `${creditCardBillCategoryPrefix}${created.name}`;
      await tx.category.upsert({
        where: { userId_type_name: { userId, type: "EXPENSE", name } },
        update: { creditCardId: created.id },
        create: { userId, type: "EXPENSE", name, creditCardId: created.id },
      });
      return created;
    });
    revalidatePath(PATH);
    return { ...serializeCard(card), emis: card.emis.map(serializeEmi) };
  } catch (err) {
    if (isDuplicateError(err)) throw new Error(`"${data.name}" already exists`);
    throw err;
  }
}

export async function updateCreditCard(id: string, input: CreditCardInput) {
  const userId = await requireUserId();
  const data = normalizeCard(creditCardSchema.parse(input));

  try {
    const card = await prisma.$transaction(async (tx) => {
      const updated = await tx.creditCard.update({ where: { id, userId }, data });
      await tx.category.updateMany({
        where: { creditCardId: id },
        data: { name: `${creditCardBillCategoryPrefix}${updated.name}` },
      });
      return updated;
    });
    revalidatePath(PATH);
    return serializeCard(card);
  } catch (err) {
    if (isNotFoundError(err)) throw new Error("Card not found");
    if (isDuplicateError(err)) throw new Error(`"${data.name}" already exists`);
    throw err;
  }
}

export async function deleteCreditCard(id: string) {
  const userId = await requireUserId();
  await prisma.creditCard.delete({ where: { id, userId } });
  revalidatePath(PATH);
}

export async function createCreditCardEmi(creditCardId: string, input: CreditCardEmiInput) {
  const userId = await requireUserId();
  const data = creditCardEmiSchema.parse(input);

  // Ownership check up front — the nested create below has no `userId`
  // scope of its own, so we verify the parent card is the caller's first.
  const card = await prisma.creditCard.findFirst({ where: { id: creditCardId, userId } });
  if (!card) throw new Error("Card not found");

  const emi = await prisma.creditCardEmi.create({ data: { ...data, creditCardId } });
  revalidatePath(PATH);
  return serializeEmi(emi);
}

export async function updateCreditCardEmi(id: string, input: CreditCardEmiInput) {
  const userId = await requireUserId();
  const data = creditCardEmiSchema.parse(input);

  const emi = await prisma.creditCardEmi.update({ where: { id, creditCard: { userId } }, data });
  revalidatePath(PATH);
  return serializeEmi(emi);
}

export async function deleteCreditCardEmi(id: string) {
  const userId = await requireUserId();
  await prisma.creditCardEmi.delete({ where: { id, creditCard: { userId } } });
  revalidatePath(PATH);
}
