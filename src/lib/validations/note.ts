import { z } from "zod";

export const noteColors = ["default", "violet", "pink", "amber", "emerald", "sky"] as const;

export const noteSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
  content: z.string().max(20000),
  color: z.enum(noteColors),
  pinned: z.boolean(),
});
export type NoteInput = z.infer<typeof noteSchema>;
