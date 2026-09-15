import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { GroceryView } from "@/components/grocery/grocery-view";

export default async function GroceryPage() {
  const userId = await requireUserId();

  const lists = await prisma.groceryList.findMany({
    where: { userId },
    orderBy: { createdAt: "asc" },
    include: { items: { orderBy: { createdAt: "asc" } } },
  });

  return <GroceryView lists={lists} />;
}
