import { z } from "zod";

export const loanSchema = z
  .object({
    name: z.string().trim().min(1, "Name is required").max(80),
    principal: z.number().positive("Principal must be greater than 0").max(1_000_000_000),
    emiAmount: z.number().positive("EMI amount must be greater than 0").max(1_000_000_000),
    totalMonths: z.number().int().positive("Tenure must be at least 1 month").max(600),
    monthsRemaining: z.number().int().min(0).max(600),
    totalPaid: z.number().min(0, "Can't be negative").max(1_000_000_000),
    currency: z.string().trim().toUpperCase().length(3, "Use a 3-letter currency code, e.g. USD"),
  })
  .refine((data) => data.monthsRemaining <= data.totalMonths, {
    message: "Months remaining can't exceed the total tenure",
    path: ["monthsRemaining"],
  });
export type LoanInput = z.infer<typeof loanSchema>;
