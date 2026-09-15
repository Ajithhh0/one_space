import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { TodosView } from "@/components/todos/todos-view";

export default async function TodosPage() {
  const userId = await requireUserId();

  const todos = await prisma.todo.findMany({
    where: { userId },
    orderBy: [{ completed: "asc" }, { dueDate: "asc" }, { createdAt: "desc" }],
  });

  return <TodosView todos={todos} />;
}
