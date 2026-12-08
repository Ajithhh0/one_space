"use server";

import { headers } from "next/headers";

import { prisma } from "@/lib/prisma";
import { Prisma } from "@/generated/prisma/client";
import { hashPassword, verifyPassword } from "@/lib/password";
import { randomToken } from "@/lib/tokens";
import { rateLimit } from "@/lib/rate-limit";
import { requireUserId } from "@/lib/session";
import { sendPasswordResetEmail, sendVerificationEmail } from "@/lib/mailer";
import {
  changePasswordSchema,
  forgotPasswordSchema,
  registerSchema,
  resetPasswordSchema,
  type ChangePasswordInput,
  type ForgotPasswordInput,
  type RegisterInput,
  type ResetPasswordInput,
} from "@/lib/validations/auth";

const VERIFICATION_TTL_MS = 24 * 60 * 60 * 1000; // 24h
const RESET_TTL_MS = 60 * 60 * 1000; // 1h
const APP_URL = process.env.APP_URL || "http://localhost:3000";

async function clientKey() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}

type ActionResult = { success: true; message?: string } | { success: false; error: string };

export async function registerAction(input: RegisterInput): Promise<ActionResult> {
  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  const { name, email, password } = parsed.data;
  const genericMessage = "Check your inbox to verify your email and finish setting up your account.";

  const ip = await clientKey();
  if (!rateLimit(`register:${ip}`, 8).success || !rateLimit(`register:${email}`, 5).success) {
    return { success: false, error: "Too many attempts. Try again in a few minutes." };
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    // Don't reveal whether the account exists — behave like it worked.
    return { success: true, message: genericMessage };
  }

  const passwordHash = await hashPassword(password);

  let user;
  try {
    user = await prisma.user.create({
      data: { name, email, password: passwordHash },
    });
  } catch (err) {
    // Two concurrent signups for the same email can both pass the
    // findUnique check above before either commits — the DB's unique
    // constraint on email is what actually prevents the duplicate; this
    // just keeps the response generic instead of surfacing a raw DB error.
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return { success: true, message: genericMessage };
    }
    throw err;
  }

  await issueVerificationToken(user.id, email);

  return { success: true, message: genericMessage };
}

async function issueVerificationToken(userId: string, email: string) {
  await prisma.verificationToken.deleteMany({ where: { identifier: email } });

  const token = randomToken();
  await prisma.verificationToken.create({
    data: { identifier: email, token, expires: new Date(Date.now() + VERIFICATION_TTL_MS) },
  });

  const url = `${APP_URL}/verify-email?token=${token}&email=${encodeURIComponent(email)}`;
  await sendVerificationEmail(email, url);
  void userId;
}

export async function resendVerificationAction(email: string): Promise<ActionResult> {
  const ip = await clientKey();
  if (!rateLimit(`resend-verify:${ip}`, 5).success || !rateLimit(`resend-verify:${email}`, 3).success) {
    return { success: false, error: "Too many attempts. Try again in a few minutes." };
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (user && !user.emailVerified) {
    await issueVerificationToken(user.id, email);
  }

  return { success: true, message: "If that account needs verifying, a new email is on its way." };
}

export async function verifyEmailAction(email: string, token: string): Promise<ActionResult> {
  const record = await prisma.verificationToken.findUnique({
    where: { identifier_token: { identifier: email, token } },
  });

  if (!record || record.expires < new Date()) {
    return { success: false, error: "This verification link is invalid or has expired." };
  }

  await prisma.$transaction([
    prisma.user.update({ where: { email }, data: { emailVerified: new Date() } }),
    prisma.verificationToken.delete({ where: { identifier_token: { identifier: email, token } } }),
  ]);

  return { success: true };
}

export async function forgotPasswordAction(input: ForgotPasswordInput): Promise<ActionResult> {
  const parsed = forgotPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  const { email } = parsed.data;

  const ip = await clientKey();
  if (!rateLimit(`forgot:${ip}`, 8).success || !rateLimit(`forgot:${email}`, 4).success) {
    return { success: false, error: "Too many attempts. Try again in a few minutes." };
  }

  const genericMessage = "If an account exists for that email, a reset link is on its way.";

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !user.password) {
    // No account, or an OAuth-only account with no password to reset.
    return { success: true, message: genericMessage };
  }

  await prisma.passwordResetToken.deleteMany({ where: { userId: user.id } });

  const token = randomToken();
  await prisma.passwordResetToken.create({
    data: { token, userId: user.id, expiresAt: new Date(Date.now() + RESET_TTL_MS) },
  });

  const url = `${APP_URL}/reset-password?token=${token}`;
  await sendPasswordResetEmail(email, url);

  return { success: true, message: genericMessage };
}

export async function resetPasswordAction(input: ResetPasswordInput): Promise<ActionResult> {
  const parsed = resetPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  const { token, password } = parsed.data;

  const ip = await clientKey();
  if (!rateLimit(`reset:${ip}`, 10).success) {
    return { success: false, error: "Too many attempts. Try again in a few minutes." };
  }

  const record = await prisma.passwordResetToken.findUnique({ where: { token } });
  if (!record || record.expiresAt < new Date()) {
    return { success: false, error: "This reset link is invalid or has expired." };
  }

  const passwordHash = await hashPassword(password);

  await prisma.$transaction([
    prisma.user.update({ where: { id: record.userId }, data: { password: passwordHash } }),
    prisma.passwordResetToken.deleteMany({ where: { userId: record.userId } }),
  ]);

  return { success: true, message: "Password updated. You can now sign in." };
}

export async function changePasswordAction(input: ChangePasswordInput): Promise<ActionResult> {
  const parsed = changePasswordSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  const { currentPassword, newPassword } = parsed.data;

  const userId = await requireUserId();

  const ip = await clientKey();
  if (!rateLimit(`change-password:${userId}`, 5).success || !rateLimit(`change-password:${ip}`, 10).success) {
    return { success: false, error: "Too many attempts. Try again in a few minutes." };
  }

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user?.password) {
    return { success: false, error: "This account doesn't have a password set." };
  }

  const valid = await verifyPassword(currentPassword, user.password);
  if (!valid) {
    return { success: false, error: "Current password is incorrect." };
  }

  const passwordHash = await hashPassword(newPassword);
  await prisma.user.update({ where: { id: userId }, data: { password: passwordHash } });

  return { success: true, message: "Password updated." };
}
