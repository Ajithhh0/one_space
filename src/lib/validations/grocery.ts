import { z } from "zod";

export const groceryListSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(80),
});
export type GroceryListInput = z.infer<typeof groceryListSchema>;

export const groceryItemSchema = z.object({
  name: z.string().trim().min(1, "Item name is required").max(120),
  quantity: z.string().trim().max(30).optional().nullable(),
});
export type GroceryItemInput = z.infer<typeof groceryItemSchema>;
