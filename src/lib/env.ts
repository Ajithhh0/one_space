import { z } from "zod";

const isProduction = process.env.NODE_ENV === "production";
// `next build` always runs with NODE_ENV=production for optimization, even
// for a local/dev build with no production secrets configured yet — per this
// project's own convention (AGENTS.md), build never touches real
// infrastructure, so it must not be blocked by production-only requirements.
// Real enforcement happens when the server actually starts (`next start`).
const isBuildPhase = process.env.NEXT_PHASE === "phase-production-build";

/** `.env.example`'s convention for "disabled" is `KEY=""`, not leaving the var unset. */
const optionalString = () => z.preprocess((v) => (v === "" ? undefined : v), z.string().min(1).optional());

const schema = z
  .object({
    DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
    DIRECT_URL: optionalString(),
    AUTH_SECRET: z.string().min(1, "AUTH_SECRET is required — generate one with `npx auth secret`"),
    APP_URL: z.preprocess(
      (v) => (v === "" ? undefined : v),
      z.string().url("APP_URL must be a valid absolute URL, e.g. https://yourapp.com").optional(),
    ),
    GOOGLE_CLIENT_ID: optionalString(),
    GOOGLE_CLIENT_SECRET: optionalString(),
    GITHUB_CLIENT_ID: optionalString(),
    GITHUB_CLIENT_SECRET: optionalString(),
    SMTP_HOST: optionalString(),
    SMTP_PORT: optionalString(),
    SMTP_USER: optionalString(),
    SMTP_PASSWORD: optionalString(),
    EMAIL_FROM: optionalString(),
  })
  .superRefine((value, ctx) => {
    if (isProduction && !isBuildPhase && !value.APP_URL) {
      ctx.addIssue({
        code: "custom",
        path: ["APP_URL"],
        message: "Required in production — without it, verification/reset emails link to localhost.",
      });
    }
    if (isProduction && !isBuildPhase && !value.SMTP_HOST) {
      ctx.addIssue({
        code: "custom",
        path: ["SMTP_HOST"],
        message:
          "Required in production — without it, verification/reset tokens are logged to stdout instead of emailed.",
      });
    }
    if (Boolean(value.GOOGLE_CLIENT_ID) !== Boolean(value.GOOGLE_CLIENT_SECRET)) {
      ctx.addIssue({
        code: "custom",
        path: ["GOOGLE_CLIENT_SECRET"],
        message: "GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET must be set together.",
      });
    }
    if (Boolean(value.GITHUB_CLIENT_ID) !== Boolean(value.GITHUB_CLIENT_SECRET)) {
      ctx.addIssue({
        code: "custom",
        path: ["GITHUB_CLIENT_SECRET"],
        message: "GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET must be set together.",
      });
    }
  });

function loadEnv() {
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((issue) => `  - ${issue.path.join(".")}: ${issue.message}`);
    throw new Error(`Invalid environment configuration:\n${issues.join("\n")}`);
  }
  return parsed.data;
}

const raw = loadEnv();

/** Validated env vars, with the same dev-only fallbacks the old ad-hoc reads used. */
export const env = {
  ...raw,
  APP_URL: raw.APP_URL ?? "http://localhost:3000",
  EMAIL_FROM: raw.EMAIL_FROM ?? "One Space <onboarding@example.com>",
};
