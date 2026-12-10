import { env } from "@/lib/env";

const APP_URL = env.APP_URL;

function parseSender(value: string): { name?: string; email: string } {
  const match = value.match(/^(.*)<(.+)>$/);
  if (match) {
    return { name: match[1].trim() || undefined, email: match[2].trim() };
  }
  return { email: value.trim() };
}

type SendEmailInput = {
  to: string;
  subject: string;
  html: string;
  text: string;
};

/**
 * Sends transactional email via Brevo's HTTP API. Falls back to logging the
 * message to the console when BREVO_API_KEY isn't configured, so auth flows
 * stay usable in local development without any email provider set up.
 */
export async function sendEmail({ to, subject, html, text }: SendEmailInput) {
  if (!env.BREVO_API_KEY) {
    console.log(
      `\n[mailer] BREVO_API_KEY not configured — logging email instead of sending.\n` +
        `To: ${to}\nSubject: ${subject}\n\n${text}\n`,
    );
    return;
  }

  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "api-key": env.BREVO_API_KEY,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      sender: parseSender(env.EMAIL_FROM),
      to: [{ email: to }],
      subject,
      htmlContent: html,
      textContent: text,
    }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Brevo send failed (${res.status}): ${body}`);
  }
}

function emailShell(heading: string, bodyHtml: string) {
  return `<!doctype html>
<html>
  <body style="margin:0;padding:0;background:#f4f4f7;font-family:-apple-system,Segoe UI,Roboto,sans-serif;">
    <table width="100%" cellpadding="0" cellspacing="0" style="padding:32px 0;">
      <tr>
        <td align="center">
          <table width="480" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:16px;overflow:hidden;">
            <tr>
              <td style="background:linear-gradient(135deg,#7c3aed,#ec4899);padding:28px 32px;">
                <img src="${APP_URL}/one_space_logo.png" width="28" height="28" alt="" style="vertical-align:middle;border-radius:8px;margin-right:10px;" />
                <span style="color:#fff;font-size:20px;font-weight:700;vertical-align:middle;">One Space</span>
              </td>
            </tr>
            <tr>
              <td style="padding:32px;color:#18181b;">
                <h1 style="font-size:18px;margin:0 0 16px;">${heading}</h1>
                ${bodyHtml}
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

function button(href: string, label: string) {
  return `<a href="${href}" style="display:inline-block;margin-top:8px;padding:12px 24px;background:linear-gradient(135deg,#7c3aed,#ec4899);color:#fff;text-decoration:none;border-radius:10px;font-weight:600;">${label}</a>`;
}

export async function sendVerificationEmail(to: string, url: string) {
  await sendEmail({
    to,
    subject: "Verify your email — One Space",
    html: emailShell(
      "Confirm your email address",
      `<p style="color:#52525b;line-height:1.6;">Welcome to One Space! Click the button below to verify <strong>${to}</strong> and finish creating your account.</p>${button(url, "Verify email")}<p style="color:#a1a1aa;font-size:12px;margin-top:24px;">This link expires in 24 hours. If you didn't create an account, you can ignore this email.</p>`,
    ),
    text: `Verify your email for One Space: ${url}`,
  });
}

export async function sendPasswordResetEmail(to: string, url: string) {
  await sendEmail({
    to,
    subject: "Reset your password — One Space",
    html: emailShell(
      "Reset your password",
      `<p style="color:#52525b;line-height:1.6;">We received a request to reset the password for <strong>${to}</strong>. Click below to choose a new one.</p>${button(url, "Reset password")}<p style="color:#a1a1aa;font-size:12px;margin-top:24px;">This link expires in 1 hour. If you didn't request this, you can ignore this email — your password won't change.</p>`,
    ),
    text: `Reset your password for One Space: ${url}`,
  });
}
