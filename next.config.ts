import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

// 'unsafe-inline' on script-src is required because the App Router injects
// inline <script> tags for RSC streaming (self.__next_f.push(...)) on every
// page — blocking it 404s/breaks hydration. Avoiding that needs per-request
// nonces generated in proxy.ts, which forces every page to render
// dynamically (loses static optimization) and widens proxy.ts's matcher
// beyond the deliberate `/dashboard/:path*` auth-gating scope — not worth it
// here. This is also Next's own documented "without nonces" recommendation
// (node_modules/next/dist/docs/01-app/02-guides/content-security-policy.md).
// style-src needs it too, for Base UI's popover/dialog/select primitives,
// which position themselves via inline style attributes.
// api.bigdatacloud.net is the reverse-geocoding lookup CurrencyDetector
// (src/components/settings/currency-detector.tsx) calls from the browser to
// auto-detect currency from the user's location.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' https: data:",
  "font-src 'self' data:",
  `connect-src 'self' https://api.bigdatacloud.net${isDev ? " ws:" : ""}`,
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

const nextConfig: NextConfig = {
  // Server Function args (including raw passwords in auth actions) are
  // otherwise printed to the terminal on every call in dev.
  logging: {
    serverFunctions: false,
  },
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self)" },
          ...(isDev
            ? []
            : [
                {
                  key: "Strict-Transport-Security",
                  value: "max-age=63072000; includeSubDomains; preload",
                },
              ]),
        ],
      },
    ];
  },
};

export default nextConfig;
