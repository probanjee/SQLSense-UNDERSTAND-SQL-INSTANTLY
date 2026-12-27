import nodemailer from "nodemailer";
import type { OtpPurpose } from "@/models/OtpToken";
import {
  buildAccountDeletedEmail,
  buildOtpEmail,
  buildWelcomeEmail,
} from "@/lib/mail/templates";

/** Error thrown when Gmail SMTP mailer credentials are not configured. */
export class MailConfigError extends Error {
  constructor(message = "SMTP mailer is not configured.") {
    super(message);
    this.name = "MailConfigError";
  }
}

/** Returns true when SMTP_USER and SMTP_PASS are set to real credentials. */
export function isMailerConfigured(): boolean {
  const user = process.env.SMTP_USER?.trim() || "";
  const pass = process.env.SMTP_PASS?.trim() || "";
  return Boolean(
    user &&
      pass &&
      !user.includes("your-gmail-address") &&
      !pass.includes("your-16-char"),
  );
}

function getTransporterConfig() {
  if (!isMailerConfigured()) {
    throw new MailConfigError();
  }

  const host = process.env.SMTP_HOST?.trim() || "smtp.gmail.com";
  const parsedPort = Number.parseInt(process.env.SMTP_PORT?.trim() || "465", 10);
  const port = Number.isFinite(parsedPort) && parsedPort > 0 ? parsedPort : 465;
  const user = process.env.SMTP_USER!.trim();
  const pass = process.env.SMTP_PASS!.trim();
  const from = process.env.EMAIL_FROM?.trim() || `SQLSense <${user}>`;

  return { host, port, user, pass, from };
}

async function sendMail(params: {
  to: string;
  subject: string;
  text: string;
  html: string;
}): Promise<void> {
  const { host, port, user, pass, from } = getTransporterConfig();
  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 10000,
  });

  await transporter.sendMail({
    from,
    to: params.to,
    subject: params.subject,
    text: params.text,
    html: params.html,
  });
}

/** Sends a welcome email to newly registered users. Never throws if SMTP is unconfigured. */
export async function sendWelcomeEmailSafe(
  to: string,
  fullName: string,
): Promise<boolean> {
  if (!isMailerConfigured()) {
    return false;
  }
  try {
    const template = buildWelcomeEmail(fullName);
    await sendMail({ to, ...template });
    return true;
  } catch (error) {
    console.error("Failed to send welcome email:", error);
    return false;
  }
}

/** Sends a 6-digit OTP email. Throws MailConfigError when SMTP is unconfigured. */
export async function sendOtpEmail(
  to: string,
  fullName: string,
  code: string,
  purpose: OtpPurpose,
): Promise<void> {
  const template = buildOtpEmail(fullName, code, purpose);
  await sendMail({ to, ...template });
}

/** Sends account deletion confirmation email safely before/after purging records. */
export async function sendAccountDeletedEmailSafe(
  to: string,
  fullName: string,
): Promise<boolean> {
  if (!isMailerConfigured()) {
    return false;
  }
  try {
    const template = buildAccountDeletedEmail(fullName);
    await sendMail({ to, ...template });
    return true;
  } catch (error) {
    console.error("Failed to send account deletion confirmation email:", error);
    return false;
  }
}
