import Link from "next/link";
import { ArrowRight, CheckSquare, NotebookPen, ShieldCheck, Sparkles, Wallet } from "lucide-react";

import { auth } from "@/auth";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { LandingReveal } from "@/components/landing/landing-reveal";

const features = [
  {
    icon: NotebookPen,
    title: "Notes",
    description: "Capture ideas with markdown, color tags and pinning — searchable the moment you save them.",
  },
  {
    icon: CheckSquare,
    title: "To-dos",
    description: "Prioritize what matters with due dates, priority levels, and a satisfying one-tap check-off.",
  },
  {
    icon: Wallet,
    title: "Expenses",
    description: "Log spending by category and watch a live breakdown chart of where your money goes.",
  },
];

const trustPoints = [
  "Passwords hashed with bcrypt, never stored in plain text",
  "Email verification and secure password reset flows",
  "Your data lives in your own database — fully open source",
];

export default async function Home() {
  const session = await auth();

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-border bg-background">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
            <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Sparkles className="size-4" />
            </span>
            One Space
          </Link>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            {session?.user ? (
              <Button render={<Link href="/dashboard" />} nativeButton={false} size="sm">
                Go to dashboard
              </Button>
            ) : (
              <>
                <Button
                  render={<Link href="/login" />}
                  nativeButton={false}
                  variant="ghost"
                  size="sm"
                  className="hidden sm:inline-flex"
                >
                  Sign in
                </Button>
                <Button render={<Link href="/register" />} nativeButton={false} size="sm">
                  Get started
                  <ArrowRight className="size-4" />
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="relative overflow-hidden bg-grid">
          <div className="mx-auto max-w-6xl px-4 pt-20 pb-24 text-center sm:px-6 sm:pt-28">
            <LandingReveal>
              <span className="glass inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-medium text-muted-foreground">
                <Sparkles className="size-3.5 text-primary" />
                Open source · self-hostable · yours
              </span>
              <h1 className="mx-auto mt-6 max-w-3xl text-4xl font-bold tracking-tight text-balance sm:text-6xl">
                Notes, to-dos and expenses in{" "}
                <span className="text-gradient">one space</span>
              </h1>
              <p className="mx-auto mt-6 max-w-xl text-lg text-muted-foreground text-balance">
                A single, fast home for everything you&apos;d otherwise scatter across three apps —
                synced securely to every device you sign into.
              </p>
              <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <Button
                  render={<Link href="/register" />}
                  nativeButton={false}
                  size="lg"
                  className="glow-primary"
                >
                  Create a free account
                  <ArrowRight className="size-4" />
                </Button>
                <Button
                  render={<Link href="/login" />}
                  nativeButton={false}
                  size="lg"
                  variant="outline"
                >
                  I already have an account
                </Button>
              </div>
            </LandingReveal>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <div className="grid gap-6 sm:grid-cols-3">
            {features.map((feature, i) => (
              <LandingReveal key={feature.title} delay={i * 0.1}>
                <div className="glass group h-full rounded-2xl p-6 hover:-translate-y-1 hover:border-primary/40 hover:shadow-xl">
                  <span className="flex size-11 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3">
                    <feature.icon className="size-5" />
                  </span>
                  <h3 className="mt-4 text-lg font-semibold">{feature.title}</h3>
                  <p className="mt-2 text-sm text-muted-foreground">{feature.description}</p>
                </div>
              </LandingReveal>
            ))}
          </div>
        </section>

        <section className="border-y border-border bg-muted/40">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
            <div className="grid gap-10 sm:grid-cols-[1fr_1.2fr] sm:items-center">
              <LandingReveal>
                <span className="flex size-11 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
                  <ShieldCheck className="size-5" />
                </span>
                <h2 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">
                  Secure by default
                </h2>
                <p className="mt-3 text-muted-foreground">
                  Built with Auth.js, hashed credentials and verified email — so you can trust it
                  with the things you actually care about keeping track of.
                </p>
              </LandingReveal>
              <LandingReveal delay={0.1}>
                <ul className="space-y-3">
                  {trustPoints.map((point) => (
                    <li key={point} className="flex items-start gap-3 text-sm">
                      <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                        <ShieldCheck className="size-3" />
                      </span>
                      <span className="text-foreground/90">{point}</span>
                    </li>
                  ))}
                </ul>
              </LandingReveal>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-3xl px-4 py-24 text-center sm:px-6">
          <LandingReveal>
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Ready to get organized?
            </h2>
            <p className="mt-3 text-muted-foreground">
              It takes less than a minute to set up your space.
            </p>
            <Button
              render={<Link href="/register" />}
              nativeButton={false}
              size="lg"
              className="mt-8 glow-primary"
            >
              Get started for free
              <ArrowRight className="size-4" />
            </Button>
          </LandingReveal>
        </section>
      </main>

      <footer className="border-t border-border py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 text-sm text-muted-foreground sm:flex-row sm:px-6">
          <p>© {new Date().getFullYear()} One Space. MIT licensed, open source.</p>
          <a
            href="https://github.com"
            target="_blank"
            rel="noreferrer"
            className="hover:text-foreground"
          >
            View on GitHub
          </a>
        </div>
      </footer>
    </div>
  );
}
