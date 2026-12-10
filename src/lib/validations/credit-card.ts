import { z } from "zod";

export const creditCardSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(80),
  creditLimit: z.number().positive("Limit must be greater than 0").max(1_000_000_000).optional().nullable(),
  /** Only meaningful when `creditLimit` is set — ignored/cleared otherwise. */
  availableCredit: z.number().max(1_000_000_000).optional().nullable(),
  currency: z.string().trim().toUpperCase().length(3, "Use a 3-letter currency code, e.g. USD"),
});
export type CreditCardInput = z.infer<typeof creditCardSchema>;

export const creditCardEmiSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(80),
  purchaseAmount: z.number().positive().max(1_000_000_000).optional().nullable(),
  monthlyAmount: z.number().positive("Monthly amount must be greater than 0").max(1_000_000_000),
  totalMonths: z.number().int().positive("Tenure must be at least 1 month").max(600),
  monthsRemaining: z.number().int().min(0).max(600),
}).refine((data) => data.monthsRemaining <= data.totalMonths, {
  message: "Months remaining can't exceed the total tenure",
  path: ["monthsRemaining"],
});
export type CreditCardEmiInput = z.infer<typeof creditCardEmiSchema>;
