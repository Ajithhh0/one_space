import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { NotesView } from "@/components/notes/notes-view";
import { noteColors } from "@/lib/validations/note";

export default async function NotesPage() {
  const userId = await requireUserId();

  const rows = await prisma.note.findMany({
    where: { userId },
    orderBy: [{ pinned: "desc" }, { updatedAt: "desc" }],
  });

  const notes = rows.map((note) => ({
    ...note,
    color: noteColors.includes(note.color as (typeof noteColors)[number])
      ? (note.color as (typeof noteColors)[number])
      : ("default" as const),
  }));

  return <NotesView notes={notes} />;
}
