"use server";

import { z } from "zod";

import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { isNotFoundError } from "@/lib/prisma-errors";
import { noteSchema, type NoteInput } from "@/lib/validations/note";

// No revalidatePath here: the client already applies each action's result
// to its own list state (see NotesView), so the server re-render that
// revalidatePath would force is pure extra round-trip cost on a DB that's
// already slow (~300ms/query) for no visible benefit.

export async function createNote(input: NoteInput) {
  const userId = await requireUserId();
  const data = noteSchema.parse(input);

  return prisma.note.create({ data: { ...data, userId } });
}

export async function updateNote(id: string, input: NoteInput) {
  const userId = await requireUserId();
  const data = noteSchema.parse(input);

  try {
    return await prisma.note.update({ where: { id, userId }, data });
  } catch (err) {
    if (isNotFoundError(err)) throw new Error("Note not found");
    throw err;
  }
}

export async function togglePinNote(id: string, pinned: boolean) {
  const userId = await requireUserId();
  const data = z.boolean().parse(pinned);

  try {
    await prisma.note.update({ where: { id, userId }, data: { pinned: data } });
  } catch (err) {
    if (isNotFoundError(err)) throw new Error("Note not found");
    throw err;
  }
}

export async function deleteNote(id: string) {
  const userId = await requireUserId();
  try {
    await prisma.note.delete({ where: { id, userId } });
  } catch (err) {
    if (isNotFoundError(err)) throw new Error("Note not found");
    throw err;
  }
}
