import { Prisma } from "@/generated/prisma/client";

/** Record didn't exist or didn't match the `where` (e.g. wrong/foreign id). */
export function isNotFoundError(err: unknown) {
  return err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2025";
}

/** Unique constraint violation (e.g. a duplicate name). */
export function isDuplicateError(err: unknown) {
  return err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002";
}
