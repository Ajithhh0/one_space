"use client";

import { useEffect, useRef } from "react";
import { currencyForCountry } from "@/lib/currency";
import { recordAutoDetectedCurrency } from "@/actions/profile";

/**
 * Runs once per account: tries to set a sensible default currency from the
 * browser's location, falling back to USD if location access is denied,
 * unavailable, or the lookup fails. Renders nothing. Controlled by the
 * `currencyAutoDetected` flag on the user so it never re-prompts once
 * resolved (including if the user has since changed it manually).
 */
export function CurrencyDetector({ currencyAutoDetected }: { currencyAutoDetected: boolean }) {
  const ran = useRef(false);

  useEffect(() => {
    if (currencyAutoDetected || ran.current) return;
    ran.current = true;

    const fallbackToUSD = () => {
      recordAutoDetectedCurrency("USD").catch(() => {});
    };

    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      fallbackToUSD();
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const { latitude, longitude } = position.coords;
          const res = await fetch(
            `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`,
          );
          if (!res.ok) throw new Error("reverse geocode request failed");
          const data: { countryCode?: string } = await res.json();
          await recordAutoDetectedCurrency(currencyForCountry(data.countryCode));
        } catch {
          fallbackToUSD();
        }
      },
      () => fallbackToUSD(),
      { timeout: 8000, maximumAge: Infinity },
    );
  }, [currencyAutoDetected]);

  return null;
}
