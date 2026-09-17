"use client";

import { useState } from "react";
import { signOut } from "next-auth/react";
import { LogOut, Loader2 } from "lucide-react";

import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { VariantProps } from "class-variance-authority";

export function SignOutButton({
  variant = "destructive",
  className,
}: VariantProps<typeof buttonVariants> & { className?: string }) {
  const [signingOut, setSigningOut] = useState(false);

  return (
    <Button
      variant={variant}
      disabled={signingOut}
      className={cn(className)}
      onClick={() => {
        setSigningOut(true);
        signOut({ callbackUrl: "/" });
      }}
    >
      {signingOut ? <Loader2 className="size-4 animate-spin" /> : <LogOut className="size-4" />}
      Sign out
    </Button>
  );
}
