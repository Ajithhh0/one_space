"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4">
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.5c-.24 1.4-1.7 4.1-5.5 4.1-3.3 0-6-2.7-6-6.2s2.7-6.2 6-6.2c1.9 0 3.1.8 3.9 1.5l2.6-2.5C16.9 3.2 14.7 2.2 12 2.2 6.9 2.2 2.7 6.4 2.7 11.5S6.9 20.8 12 20.8c6.9 0 9.6-4.8 9.6-7.3 0-.5 0-.9-.1-1.3H12z"
      />
    </svg>
  );
}

function GitHubIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="currentColor">
      <path d="M12 2C6.48 2 2 6.58 2 12.2c0 4.5 2.87 8.32 6.84 9.67.5.1.68-.22.68-.5v-1.8c-2.78.62-3.37-1.36-3.37-1.36-.45-1.18-1.11-1.5-1.11-1.5-.9-.64.07-.63.07-.63 1 .07 1.53 1.05 1.53 1.05.9 1.57 2.34 1.12 2.91.86.09-.66.35-1.12.64-1.38-2.22-.26-4.56-1.14-4.56-5.07 0-1.12.39-2.03 1.03-2.75-.1-.26-.45-1.3.1-2.71 0 0 .84-.28 2.75 1.05a9.3 9.3 0 0 1 5 0c1.9-1.33 2.75-1.05 2.75-1.05.55 1.41.2 2.45.1 2.71.64.72 1.03 1.63 1.03 2.75 0 3.94-2.34 4.8-4.57 5.06.36.32.68.94.68 1.9v2.82c0 .28.18.61.69.5A10.2 10.2 0 0 0 22 12.2C22 6.58 17.52 2 12 2Z" />
    </svg>
  );
}

export function OAuthButtons({
  providers,
}: {
  providers: { google: boolean; github: boolean };
}) {
  const [loading, setLoading] = useState<string | null>(null);

  if (!providers.google && !providers.github) return null;

  return (
    <div className="space-y-4">
      <div className="grid gap-2 sm:grid-cols-2">
        {providers.google && (
          <Button
            type="button"
            variant="outline"
            disabled={loading !== null}
            onClick={() => {
              setLoading("google");
              signIn("google", { callbackUrl: "/dashboard" });
            }}
          >
            {loading === "google" ? <Loader2 className="size-4 animate-spin" /> : <GoogleIcon />}
            Google
          </Button>
        )}
        {providers.github && (
          <Button
            type="button"
            variant="outline"
            disabled={loading !== null}
            onClick={() => {
              setLoading("github");
              signIn("github", { callbackUrl: "/dashboard" });
            }}
          >
            {loading === "github" ? <Loader2 className="size-4 animate-spin" /> : <GitHubIcon />}
            GitHub
          </Button>
        )}
      </div>
      <div className="flex items-center gap-3">
        <Separator className="flex-1" />
        <span className="text-xs text-muted-foreground">OR</span>
        <Separator className="flex-1" />
      </div>
    </div>
  );
}
