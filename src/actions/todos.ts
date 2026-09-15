"use server";

import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { todoSchema, type TodoInput } from "@/lib/validations/todo";

export async function createTodo(input: TodoInput) {
  const userId = await requireUserId();
  const data = todoSchema.parse(input);

  const todo = await prisma.todo.create({ data: { ...data, userId } });
  revalidatePath("/dashboard/todos");
  return todo;
}

export async function updateTodo(id: string, input: TodoInput) {
  const userId = await requireUserId();
  const data = todoSchema.parse(input);

  const todo = await prisma.todo.update({ where: { id, userId }, data });
  revalidatePath("/dashboard/todos");
  return todo;
}

export async function toggleTodo(id: string, completed: boolean) {
  const userId = await requireUserId();
  await prisma.todo.update({ where: { id, userId }, data: { completed } });
  revalidatePath("/dashboard/todos");
}

export async function deleteTodo(id: string) {
  const userId = await requireUserId();
  await prisma.todo.delete({ where: { id, userId } });
  revalidatePath("/dashboard/todos");
}
