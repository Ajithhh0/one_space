import type { NoteInput } from "@/lib/validations/note";

export const noteColorMap: Record<NoteInput["color"], { dot: string; ring: string }> = {
  default: { dot: "bg-muted-foreground/50", ring: "border-l-muted-foreground/40" },
  violet: { dot: "bg-violet-500", ring: "border-l-violet-500" },
  pink: { dot: "bg-pink-500", ring: "border-l-pink-500" },
  amber: { dot: "bg-amber-500", ring: "border-l-amber-500" },
  emerald: { dot: "bg-emerald-500", ring: "border-l-emerald-500" },
  sky: { dot: "bg-sky-500", ring: "border-l-sky-500" },
};
