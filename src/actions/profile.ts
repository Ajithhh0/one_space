"use server";

import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { updateProfileSchema, type UpdateProfileInput } from "@/lib/validations/auth";
import { currencySchema } from "@/lib/validations/currency";
import { isSupportedCurrency } from "@/lib/currency";

export async function updateProfile(input: UpdateProfileInput) {
  const userId = await requireUserId();
  const data = updateProfileSchema.parse(input);

  await prisma.user.update({ where: { id: userId }, data });
  revalidatePath("/dashboard/settings");
}

/** Explicit currency change from the settings page. */
export async function updateCurrency(currency: string) {
  const userId = await requireUserId();
  const { currency: validCurrency } = currencySchema.parse({ currency });

  await prisma.user.update({
    where: { id: userId },
    data: { currency: validCurrency, currencyAutoDetected: true },
  });
  revalidatePath("/dashboard/settings");
  revalidatePath("/dashboard/money-tracker");
  revalidatePath("/dashboard");
}

/**
 * One-time write from the client-side location detector (see
 * CurrencyDetector). Only applies if we haven't already resolved a
 * currency for this user, so a stale/slow browser call can't clobber a
 * value the user has since chosen manually in settings.
 */
export async function recordAutoDetectedCurrency(currency: string) {
  const userId = await requireUserId();
  if (!isSupportedCurrency(currency)) return;

  await prisma.user.updateMany({
    where: { id: userId, currencyAutoDetected: false },
    data: { currency, currencyAutoDetected: true },
  });
  revalidatePath("/dashboard/money-tracker");
  revalidatePath("/dashboard");
}
