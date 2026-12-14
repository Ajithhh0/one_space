"use server";

import { z } from "zod";

import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { isNotFoundError } from "@/lib/prisma-errors";
import { groceryItemSchema, groceryListSchema } from "@/lib/validations/grocery";

export async function createGroceryList(name: string) {
  const userId = await requireUserId();
  const data = groceryListSchema.parse({ name });

  const list = await prisma.groceryList.create({ data: { ...data, userId } });
  return { id: list.id, name: list.name };
}

export async function renameGroceryList(id: string, name: string) {
  const userId = await requireUserId();
  const data = groceryListSchema.parse({ name });

  try {
    const list = await prisma.groceryList.update({ where: { id, userId }, data });
    return { id: list.id, name: list.name };
  } catch (err) {
    if (isNotFoundError(err)) throw new Error("List not found");
    throw err;
  }
}

export async function deleteGroceryList(id: string) {
  const userId = await requireUserId();
  try {
    await prisma.groceryList.delete({ where: { id, userId } });
  } catch (err) {
    if (isNotFoundError(err)) throw new Error("List not found");
    throw err;
  }
}

export async function addGroceryItem(listId: string, input: { name: string; quantity?: string | null }) {
  const userId = await requireUserId();
  const data = groceryItemSchema.parse(input);

  // Ownership check up front — the nested create below has no `userId`
  // scope of its own, so we verify the parent list is the caller's first.
  const list = await prisma.groceryList.findFirst({ where: { id: listId, userId } });
  if (!list) throw new Error("List not found");

  const item = await prisma.groceryItem.create({ data: { ...data, groceryListId: listId } });
  return item;
}

export async function toggleGroceryItem(id: string, checked: boolean) {
  const userId = await requireUserId();
  const data = z.boolean().parse(checked);

  try {
    await prisma.groceryItem.update({ where: { id, list: { userId } }, data: { checked: data } });
  } catch (err) {
    if (isNotFoundError(err)) throw new Error("Item not found");
    throw err;
  }
}

export async function deleteGroceryItem(id: string) {
  const userId = await requireUserId();
  try {
    await prisma.groceryItem.delete({ where: { id, list: { userId } } });
  } catch (err) {
    if (isNotFoundError(err)) throw new Error("Item not found");
    throw err;
  }
}

export async function clearCheckedItems(listId: string) {
  const userId = await requireUserId();
  await prisma.groceryItem.deleteMany({
    where: { groceryListId: listId, checked: true, list: { userId } },
  });
}
