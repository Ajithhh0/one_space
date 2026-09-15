import Link from "next/link";
import { CheckCircle2, MailWarning, XCircle } from "lucide-react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ResendVerificationForm } from "@/components/auth/resend-verification-form";
import { verifyEmailAction } from "@/actions/auth";

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; email?: string }>;
}) {
  const { token, email } = await searchParams;

  if (!token || !email) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Verify your email</CardTitle>
          <CardDescription>
            Enter your email and we&apos;ll send a fresh verification link.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ResendVerificationForm />
        </CardContent>
      </Card>
    );
  }

  const result = await verifyEmailAction(email, token);

  return (
    <Card>
      <CardContent className="flex flex-col items-center gap-4 py-8 text-center">
        {result.success ? (
          <>
            <span className="flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary">
              <CheckCircle2 className="size-7" />
            </span>
            <div>
              <h1 className="text-lg font-semibold">Email verified</h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Your account is ready to go.
              </p>
            </div>
            <Button render={<Link href="/login" />} nativeButton={false} className="mt-2">
              Sign in
            </Button>
          </>
        ) : (
          <>
            <span className="flex size-14 items-center justify-center rounded-full bg-destructive/10 text-destructive">
              <XCircle className="size-7" />
            </span>
            <div>
              <h1 className="text-lg font-semibold">Verification failed</h1>
              <p className="mt-1 text-sm text-muted-foreground">{result.error}</p>
            </div>
            <div className="mt-2 w-full space-y-4">
              <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
                <MailWarning className="size-4" />
                Need a new link?
              </div>
              <ResendVerificationForm defaultEmail={email} />
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
