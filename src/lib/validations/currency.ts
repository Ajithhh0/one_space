import { z } from "zod";
import { CURRENCY_CODES } from "@/lib/currency";

export const currencySchema = z.object({
  currency: z.enum(CURRENCY_CODES as [string, ...string[]]),
});
export type CurrencyInput = z.infer<typeof currencySchema>;
