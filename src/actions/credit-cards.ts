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

/**
 * `availableCredit` only makes sense alongside a `creditLimit` — null when
 * there isn't one. A brand-new card defaults blank to "fully available"
 * (nothing's been charged yet). An *edited* card must NOT reuse that
 * default — on an existing card, blank has to mean "leave it as whatever
 * it currently is," or clearing the field (which the dialog's own help
 * text invites) would silently wipe out everything real transactions have
 * tracked, resetting straight back to the full limit.
 */
function normalizeNewCard(data: CreditCardInput) {
  return {
    ...data,
    availableCredit: data.creditLimit == null ? null : data.availableCredit ?? data.creditLimit,
  };
}

function normalizeCardUpdate(
  data: CreditCardInput,
  current: { creditLimit: unknown; availableCredit: unknown },
) {
  if (data.creditLimit == null) {
    return { ...data, availableCredit: null };
  }
  if (data.availableCredit != null) {
    return data; // explicit value — use exactly what was submitted.
  }
  if (current.availableCredit == null) {
    return { ...data, availableCredit: data.creditLimit }; // wasn't tracked before — start fully available.
  }
  // Blank means "don't touch what's owed" — shift available credit by
  // however much the limit itself changed (e.g. a bank raising the limit
  // by $500 should raise availableCredit by $500 too), rather than either
  // freezing it or resetting it to the new limit outright.
  const delta = data.creditLimit - Number(current.creditLimit);
  return { ...data, availableCredit: Number(current.availableCredit) + delta };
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
  const data = normalizeNewCard(creditCardSchema.parse(input));

  try {
    const card = await prisma.$transaction(async (tx) => {
      const created = await tx.creditCard.create({ data: { ...data, userId }, include: { emis: true } });
      const name = `${creditCardBillCategoryPrefix}${created.name}`;

      // A brand-new card can never legitimately have a category already
      // waiting for it — if one exists by this derived name, it's some
      // unrelated category the user made themselves (possibly with real
      // expense history), not ours to silently take over.
      const existingCategory = await tx.category.findUnique({
        where: { userId_type_name: { userId, type: "EXPENSE", name } },
      });
      if (existingCategory) {
        throw new Error(`A category named "${name}" already exists — rename it first`);
      }

      await tx.category.create({ data: { userId, type: "EXPENSE", name, creditCardId: created.id } });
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
  const parsed = creditCardSchema.parse(input);

  try {
    const card = await prisma.$transaction(async (tx) => {
      const existing = await tx.creditCard.findFirst({
        where: { id, userId },
        select: { creditLimit: true, availableCredit: true },
      });
      if (!existing) throw new Error("Card not found");
      const data = normalizeCardUpdate(parsed, existing);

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
    if (isDuplicateError(err)) throw new Error(`"${parsed.name}" already exists`);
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
