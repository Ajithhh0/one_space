"use server";

import { z } from "zod";

import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { isNotFoundError } from "@/lib/prisma-errors";
import { todoSchema, type TodoInput } from "@/lib/validations/todo";

// No revalidatePath here: the client already applies each action's result
// to its own list state (see TodosView), so the server re-render that
// revalidatePath would force is pure extra round-trip cost on a DB that's
// already slow (~300ms/query) for no visible benefit.

export async function createTodo(input: TodoInput) {
  const userId = await requireUserId();
  const data = todoSchema.parse(input);

  return prisma.todo.create({ data: { ...data, userId } });
}

export async function updateTodo(id: string, input: TodoInput) {
  const userId = await requireUserId();
  const data = todoSchema.parse(input);

  try {
    return await prisma.todo.update({ where: { id, userId }, data });
  } catch (err) {
    if (isNotFoundError(err)) throw new Error("Todo not found");
    throw err;
  }
}

export async function toggleTodo(id: string, completed: boolean) {
  const userId = await requireUserId();
  const data = z.boolean().parse(completed);

  try {
    await prisma.todo.update({ where: { id, userId }, data: { completed: data } });
  } catch (err) {
    if (isNotFoundError(err)) throw new Error("Todo not found");
    throw err;
  }
}

export async function deleteTodo(id: string) {
  const userId = await requireUserId();
  try {
    await prisma.todo.delete({ where: { id, userId } });
  } catch (err) {
    if (isNotFoundError(err)) throw new Error("Todo not found");
    throw err;
  }
}
