import { z } from "zod";

import { transactionTypes } from "@/lib/validations/expense";

export const categorySchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(50),
  type: z.enum(transactionTypes),
  budget: z.number().nonnegative("Budget can't be negative").max(1_000_000_000).nullable().optional(),
});
export type CategoryInput = z.infer<typeof categorySchema>;

export const updateCategorySchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(50),
  budget: z.number().nonnegative("Budget can't be negative").max(1_000_000_000).nullable(),
});
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
