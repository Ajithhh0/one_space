import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { Sidebar } from "@/components/layout/sidebar";
import { MobileNav } from "@/components/layout/mobile-nav";
import { Topbar } from "@/components/layout/topbar";
import { PageTransition } from "@/components/layout/page-transition";
import { CurrencyDetector } from "@/components/settings/currency-detector";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { currencyAutoDetected: true },
  });

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar user={session.user} />
        <main className="flex-1 px-4 pb-20 pt-6 sm:px-6 sm:pb-6">
          <PageTransition>{children}</PageTransition>
        </main>
      </div>
      <MobileNav />
      <CurrencyDetector currencyAutoDetected={user?.currencyAutoDetected ?? true} />
    </div>
  );
}
