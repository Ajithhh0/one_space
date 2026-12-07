"use client";

import { useEffect, useState } from "react";
import { Download, Share, SquarePlus } from "lucide-react";

import { Button } from "@/components/ui/button";

// Not in lib.dom.d.ts yet — Chromium-only event delivered before the
// browser would otherwise show its own install UI.
type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

function isStandalone() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function isIos() {
  const ua = navigator.userAgent;
  // iPadOS 13+ reports as "Macintosh" but, unlike a real Mac, has touch.
  return /iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
}

export function InstallAppCard() {
  const [installed, setInstalled] = useState(false);
  const [ios, setIos] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    // `window`/`navigator` don't exist during SSR, so this client-only read
    // can't move into the initial `useState` without a hydration mismatch.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setInstalled(isStandalone());
    setIos(isIos());

    function onBeforeInstallPrompt(e: Event) {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    }
    function onInstalled() {
      setInstalled(true);
      setDeferredPrompt(null);
    }

    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  async function handleInstall() {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
  }

  if (installed) {
    return <p className="text-sm text-muted-foreground">Installed on this device.</p>;
  }

  if (deferredPrompt) {
    return (
      <Button onClick={handleInstall}>
        <Download className="size-4" />
        Install app
      </Button>
    );
  }

  if (ios) {
    return (
      <p className="flex flex-wrap items-center gap-1 text-sm text-muted-foreground">
        Tap the Share icon <Share className="inline size-3.5" /> in Safari, then{" "}
        <span className="inline-flex items-center gap-1 font-medium text-foreground">
          <SquarePlus className="size-3.5" /> Add to Home Screen
        </span>
        .
      </p>
    );
  }

  return (
    <p className="text-sm text-muted-foreground">
      Look for &quot;Install app&quot; or &quot;Add to Home Screen&quot; in your browser&apos;s
      menu.
    </p>
  );
}
