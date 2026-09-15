import { z } from "zod";

export const priorities = ["LOW", "MEDIUM", "HIGH"] as const;
export type Priority = (typeof priorities)[number];

export const todoSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
  notes: z.string().max(2000).optional().nullable(),
  priority: z.enum(priorities),
  dueDate: z.date().optional().nullable(),
});
export type TodoInput = z.infer<typeof todoSchema>;
