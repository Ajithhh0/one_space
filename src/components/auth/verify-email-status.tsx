"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2, MailWarning, XCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ResendVerificationForm } from "@/components/auth/resend-verification-form";
import { verifyEmailAction } from "@/actions/auth";

type Status =
  | { done: false }
  | { done: true; success: true }
  | { done: true; success: false; error: string };

/**
 * Verifies on the client, after the page has loaded, rather than during the
 * server-rendered GET response. Email clients and security gateways
 * prefetch links in emails to scan them — a GET that consumes the one-use
 * token itself would get burned by that prefetch before the user ever
 * clicks, leaving them with a "invalid or expired" error on a link they
 * never actually opened.
 */
export function VerifyEmailStatus({ email, token }: { email: string; token: string }) {
  const [status, setStatus] = useState<Status>({ done: false });
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    verifyEmailAction(email, token).then((result) => {
      setStatus(
        result.success ? { done: true, success: true } : { done: true, success: false, error: result.error },
      );
    });
  }, [email, token]);

  if (!status.done) {
    return (
      <div className="flex flex-col items-center gap-4 py-8 text-center">
        <Loader2 className="size-7 animate-spin text-muted-foreground" />
        <p className="text-sm text-muted-foreground">Verifying your email…</p>
      </div>
    );
  }

  if (status.success) {
    return (
      <div className="flex flex-col items-center gap-4 py-8 text-center">
        <span className="flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary">
          <CheckCircle2 className="size-7" />
        </span>
        <div>
          <h1 className="text-lg font-semibold">Email verified</h1>
          <p className="mt-1 text-sm text-muted-foreground">Your account is ready to go.</p>
        </div>
        <Button render={<Link href="/login" />} nativeButton={false} className="mt-2">
          Sign in
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-4 py-8 text-center">
      <span className="flex size-14 items-center justify-center rounded-full bg-destructive/10 text-destructive">
        <XCircle className="size-7" />
      </span>
      <div>
        <h1 className="text-lg font-semibold">Verification failed</h1>
        <p className="mt-1 text-sm text-muted-foreground">{status.error}</p>
      </div>
      <div className="mt-2 w-full space-y-4">
        <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
          <MailWarning className="size-4" />
          Need a new link?
        </div>
        <ResendVerificationForm defaultEmail={email} />
      </div>
    </div>
  );
}
