import { z } from "zod";

export const cashBalanceSchema = z.object({
  balance: z.number().max(1_000_000_000),
});
export type CashBalanceInput = z.infer<typeof cashBalanceSchema>;
