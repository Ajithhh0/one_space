"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { isNotFoundError } from "@/lib/prisma-errors";
import { noteSchema, type NoteInput } from "@/lib/validations/note";

const PATH = "/dashboard/notes";

export async function createNote(input: NoteInput) {
  const userId = await requireUserId();
  const data = noteSchema.parse(input);

  const note = await prisma.note.create({ data: { ...data, userId } });
  revalidatePath(PATH);
  return note;
}

export async function updateNote(id: string, input: NoteInput) {
  const userId = await requireUserId();
  const data = noteSchema.parse(input);

  try {
    const note = await prisma.note.update({ where: { id, userId }, data });
    revalidatePath(PATH);
    return note;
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
    revalidatePath(PATH);
  } catch (err) {
    if (isNotFoundError(err)) throw new Error("Note not found");
    throw err;
  }
}

export async function deleteNote(id: string) {
  const userId = await requireUserId();
  try {
    await prisma.note.delete({ where: { id, userId } });
    revalidatePath(PATH);
  } catch (err) {
    if (isNotFoundError(err)) throw new Error("Note not found");
    throw err;
  }
}
