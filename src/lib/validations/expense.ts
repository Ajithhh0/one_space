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

export const paymentSources = ["BANK_ACCOUNT", "CREDIT_CARD", "CASH"] as const;
export type PaymentSource = (typeof paymentSources)[number];

export const paymentSourceLabels: Record<PaymentSource, string> = {
  BANK_ACCOUNT: "Bank account",
  CREDIT_CARD: "Credit card",
  CASH: "Cash",
};

export const expenseSchema = z
  .object({
    type: z.enum(transactionTypes),
    amount: z.number().positive("Amount must be greater than 0").max(1_000_000_000),
    currency: z
      .string()
      .trim()
      .toUpperCase()
      .length(3, "Use a 3-letter currency code, e.g. USD"),
    category: z.string().trim().min(1, "Category is required").max(50),
    paymentSource: z.enum(paymentSources),
    bankAccountId: z.string().min(1).optional().nullable(),
    creditCardId: z.string().min(1).optional().nullable(),
    note: z.string().max(500).optional().nullable(),
    date: z.date(),
  })
  .superRefine((data, ctx) => {
    if (data.paymentSource === "BANK_ACCOUNT" && !data.bankAccountId) {
      ctx.addIssue({ code: "custom", path: ["bankAccountId"], message: "Select a bank account" });
    }
    if (data.paymentSource === "CREDIT_CARD" && !data.creditCardId) {
      ctx.addIssue({ code: "custom", path: ["creditCardId"], message: "Select a credit card" });
    }
    if (data.type === "INCOME" && data.paymentSource === "CREDIT_CARD") {
      ctx.addIssue({
        code: "custom",
        path: ["paymentSource"],
        message: "Income can't be paid into a credit card",
      });
    }
  });
export type ExpenseInput = z.infer<typeof expenseSchema>;
