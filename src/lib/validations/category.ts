import { z } from "zod";

import { transactionTypes } from "@/lib/validations/expense";

export const categorySchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(50),
  type: z.enum(transactionTypes),
});
export type CategoryInput = z.infer<typeof categorySchema>;

export const renameCategorySchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(50),
});
export type RenameCategoryInput = z.infer<typeof renameCategorySchema>;
