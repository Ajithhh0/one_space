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

export const incomeCategories = [
  "Salary",
  "Freelance",
  "Business",
  "Investment",
  "Gifts",
  "Refunds",
  "Other",
] as const;

export const transactionTypes = ["EXPENSE", "INCOME"] as const;
export type TransactionType = (typeof transactionTypes)[number];

export function categoriesForType(type: TransactionType): readonly string[] {
  return type === "INCOME" ? incomeCategories : expenseCategories;
}

export const paymentMethods = ["UPI", "CREDIT_CARD", "DEBIT_CARD", "CASH"] as const;
export type PaymentMethod = (typeof paymentMethods)[number];

export const paymentMethodLabels: Record<PaymentMethod, string> = {
  UPI: "UPI",
  CREDIT_CARD: "Credit card",
  DEBIT_CARD: "Debit card",
  CASH: "Cash",
};

export const expenseSchema = z.object({
  type: z.enum(transactionTypes),
  amount: z.number().positive("Amount must be greater than 0").max(1_000_000_000),
  currency: z
    .string()
    .trim()
    .toUpperCase()
    .length(3, "Use a 3-letter currency code, e.g. USD"),
  category: z.string().trim().min(1, "Category is required").max(50),
  paymentMethod: z.enum(paymentMethods),
  note: z.string().max(500).optional().nullable(),
  date: z.date(),
});
export type ExpenseInput = z.infer<typeof expenseSchema>;
