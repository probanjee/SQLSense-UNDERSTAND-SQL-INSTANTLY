import type { OtpPurpose } from "@/models/OtpToken";

export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function wrapEmailShell(title: string, bodyHtml: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:24px 16px;background-color:#f7f4ee;color:#1f1b16;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;margin:0 auto;background-color:#fdfbf7;border:1px solid rgba(31,27,22,0.12);border-radius:12px;">
    <tr>
      <td style="padding:24px 28px;border-bottom:1px solid rgba(31,27,22,0.08);">
        <span style="font-size:18px;font-weight:700;letter-spacing:-0.02em;color:#1f1b16;">SQL</span><span style="font-size:18px;font-weight:400;letter-spacing:-0.02em;color:#1f1b16;">Sense</span>
      </td>
    </tr>
    <tr>
      <td style="padding:28px;">
        ${bodyHtml}
      </td>
    </tr>
    <tr>
      <td style="padding:18px 28px;border-top:1px solid rgba(31,27,22,0.08);font-size:12px;line-height:1.5;color:#7b7266;">
        SQLSense — Understand SQL Instantly &middot; Browser-side AST explanation &amp; SQL practice
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function buildWelcomeEmail(fullName: string): {
  subject: string;
  text: string;
  html: string;
} {
  const safeName = escapeHtml(fullName || "SQL learner");
  const plainName = fullName || "SQL learner";

  return {
    subject: "Welcome to SQLSense — Start explaining & practicing SQL",
    text: `Hi ${plainName},\n\nWelcome to SQLSense! Your account is ready.\n\nYou can now save parsed SELECT explanations to your personal history, track progress across 300 SQL practice problems (Easy, Intermediate, and Hard), and verify your email from your Account settings.\n\nAs always, SQL parsing happens locally in your browser without touching a live database.\n\n— Prosun Banerjee, SQLSense`,
    html: wrapEmailShell(
      "Welcome to SQLSense",
      `<h1 style="margin:0 0 12px;font-size:22px;font-weight:600;color:#1f1b16;">Welcome to SQLSense, ${safeName}</h1>
      <p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#5e554a;">
        Your SQLSense account is active. You can now save query breakdowns to MongoDB-backed history, customize your profile, and practice across 300 Easy, Intermediate, and Hard SQL challenges.
      </p>
      <div style="margin:18px 0;padding:14px 16px;background-color:#f7f4ee;border:1px solid rgba(31,27,22,0.1);border-radius:8px;font-size:14px;line-height:1.6;color:#1f1b16;">
        <strong>Privacy reminder:</strong> SQL pasted in the workbench and practice editor is parsed client-side in your browser and never runs against a live database.
      </div>
      <p style="margin:18px 0 0;font-size:14px;line-height:1.6;color:#5e554a;">
        Happy querying,<br />
        <strong style="color:#1f1b16;">SQLSense</strong>
      </p>`,
    ),
  };
}

const OTP_COPY: Record<
  OtpPurpose,
  { subject: string; heading: string; intro: string }
> = {
  verify_email: {
    subject: "Verify your SQLSense email address",
    heading: "Verify your email address",
    intro:
      "Enter this 6-digit verification code in your SQLSense Account settings to confirm ownership of your email.",
  },
  sign_in: {
    subject: "Your SQLSense sign-in code",
    heading: "Sign in with a one-time code",
    intro:
      "Enter this 6-digit one-time passcode on the SQLSense sign-in page to access your account.",
  },
  reset_password: {
    subject: "Reset your SQLSense password",
    heading: "Password reset verification code",
    intro:
      "Use this 6-digit code to finish resetting your SQLSense password. If you did not request a reset, you can safely ignore this email.",
  },
  delete_account: {
    subject: "Confirm SQLSense account deletion",
    heading: "Account deletion verification code",
    intro:
      "Use this 6-digit confirmation code before holding the Delete Account button on SQLSense. If you did not request account deletion, secure your account immediately.",
  },
};

export function buildOtpEmail(
  fullName: string,
  code: string,
  purpose: OtpPurpose,
): { subject: string; text: string; html: string } {
  const safeName = escapeHtml(fullName || "there");
  const safeCode = escapeHtml(code);
  const copy = OTP_COPY[purpose];

  return {
    subject: `${copy.subject} (${code})`,
    text: `Hi ${fullName || "there"},\n\n${copy.intro}\n\nVerification code: ${code}\nExpires in: 10 minutes\n\nNever share this code with anyone.\n\n— SQLSense`,
    html: wrapEmailShell(
      copy.subject,
      `<h1 style="margin:0 0 12px;font-size:21px;font-weight:600;color:#1f1b16;">${escapeHtml(copy.heading)}</h1>
      <p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#5e554a;">
        Hi ${safeName}, ${escapeHtml(copy.intro)}
      </p>
      <div style="margin:20px 0;padding:18px;text-align:center;background-color:#f7f4ee;border:1px solid rgba(31,27,22,0.14);border-radius:10px;">
        <span style="font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:30px;font-weight:700;letter-spacing:0.25em;color:#1d4ed8;">${safeCode}</span>
      </div>
      <p style="margin:0;font-size:13px;line-height:1.55;color:#7b7266;">
        This code expires in <strong>10 minutes</strong> and can only be used once. Do not share this code with anyone.
      </p>`,
    ),
  };
}

export function buildAccountDeletedEmail(fullName: string): {
  subject: string;
  text: string;
  html: string;
} {
  const safeName = escapeHtml(fullName || "there");
  const timestamp = new Date().toISOString();

  return {
    subject: "Your SQLSense account has been deleted",
    text: `Hi ${fullName || "there"},\n\nThis confirms that your SQLSense account, saved query history, and practice progress were permanently deleted at ${timestamp}.\n\nIf you decide to return in the future, you can create a new account anytime.\n\n— SQLSense`,
    html: wrapEmailShell(
      "Account deleted",
      `<h1 style="margin:0 0 12px;font-size:21px;font-weight:600;color:#1f1b16;">Account permanently deleted</h1>
      <p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#5e554a;">
        Hi ${safeName}, this is a confirmation that your SQLSense profile, saved query history, verification tokens, and practice progress were permanently removed on <strong style="color:#1f1b16;">${escapeHtml(timestamp)}</strong>.
      </p>
      <p style="margin:0;font-size:14px;line-height:1.6;color:#5e554a;">
        Thank you for learning SQL with SQLSense. You are welcome back anytime.
      </p>`,
    ),
  };
}
