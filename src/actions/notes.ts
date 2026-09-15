"use server";

import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { noteSchema, type NoteInput } from "@/lib/validations/note";

export async function createNote(input: NoteInput) {
  const userId = await requireUserId();
  const data = noteSchema.parse(input);

  const note = await prisma.note.create({ data: { ...data, userId } });
  revalidatePath("/dashboard/notes");
  return note;
}

export async function updateNote(id: string, input: NoteInput) {
  const userId = await requireUserId();
  const data = noteSchema.parse(input);

  const note = await prisma.note.update({
    where: { id, userId },
    data,
  });
  revalidatePath("/dashboard/notes");
  return note;
}

export async function togglePinNote(id: string, pinned: boolean) {
  const userId = await requireUserId();
  await prisma.note.update({ where: { id, userId }, data: { pinned } });
  revalidatePath("/dashboard/notes");
}

export async function deleteNote(id: string) {
  const userId = await requireUserId();
  await prisma.note.delete({ where: { id, userId } });
  revalidatePath("/dashboard/notes");
}
