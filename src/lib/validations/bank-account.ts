import { z } from "zod";

export const bankAccountSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(80),
  balance: z.number().max(1_000_000_000),
  currency: z.string().trim().toUpperCase().length(3, "Use a 3-letter currency code, e.g. USD"),
});
export type BankAccountInput = z.infer<typeof bankAccountSchema>;
