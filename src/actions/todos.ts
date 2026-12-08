"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { isNotFoundError } from "@/lib/prisma-errors";
import { todoSchema, type TodoInput } from "@/lib/validations/todo";

const PATH = "/dashboard/todos";

export async function createTodo(input: TodoInput) {
  const userId = await requireUserId();
  const data = todoSchema.parse(input);

  const todo = await prisma.todo.create({ data: { ...data, userId } });
  revalidatePath(PATH);
  return todo;
}

export async function updateTodo(id: string, input: TodoInput) {
  const userId = await requireUserId();
  const data = todoSchema.parse(input);

  try {
    const todo = await prisma.todo.update({ where: { id, userId }, data });
    revalidatePath(PATH);
    return todo;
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
    revalidatePath(PATH);
  } catch (err) {
    if (isNotFoundError(err)) throw new Error("Todo not found");
    throw err;
  }
}

export async function deleteTodo(id: string) {
  const userId = await requireUserId();
  try {
    await prisma.todo.delete({ where: { id, userId } });
    revalidatePath(PATH);
  } catch (err) {
    if (isNotFoundError(err)) throw new Error("Todo not found");
    throw err;
  }
}
