"use server";

import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { cashBalanceSchema } from "@/lib/validations/cash-balance";

export async function updateCashBalance(balance: number) {
  const userId = await requireUserId();
  const data = cashBalanceSchema.parse({ balance });

  const user = await prisma.user.update({
    where: { id: userId },
    data: { cashBalance: data.balance },
    select: { cashBalance: true },
  });
  revalidatePath("/dashboard/money-tracker");
  return Number(user.cashBalance);
}
