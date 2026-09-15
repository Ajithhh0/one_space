import { z } from "zod";

export const expenseCategories = [
  "Food & Drink",
  "Groceries",
  "Housing",
  "Transport",
  "Utilities",
  "Health",
  "Shopping",
  "Entertainment",
  "Travel",
  "Other",
] as const;

export const expenseSchema = z.object({
  amount: z.number().positive("Amount must be greater than 0").max(1_000_000_000),
  currency: z
    .string()
    .trim()
    .toUpperCase()
    .length(3, "Use a 3-letter currency code, e.g. USD"),
  category: z.string().trim().min(1, "Category is required").max(50),
  note: z.string().max(500).optional().nullable(),
  date: z.date(),
});
export type ExpenseInput = z.infer<typeof expenseSchema>;
