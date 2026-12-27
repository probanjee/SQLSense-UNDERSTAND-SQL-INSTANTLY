import { NextResponse } from "next/server";
import { AuthConfigError } from "@/lib/auth/session";
import { DatabaseConfigError } from "@/lib/db/mongoose";
import { MailConfigError } from "@/lib/mail/mailer";

/**
 * Maps server-side configuration or unexpected errors to safe JSON error responses.
 */
export function serverErrorResponse(
  error: unknown,
  fallbackMessage: string,
): NextResponse {
  if (error instanceof DatabaseConfigError) {
    return NextResponse.json(
      { error: "Database is not configured. Set MONGODB_URI in your environment." },
      { status: 503 },
    );
  }
  if (error instanceof AuthConfigError) {
    return NextResponse.json(
      { error: "Authentication is not configured. Set AUTH_SECRET in your environment." },
      { status: 503 },
    );
  }
  if (error instanceof MailConfigError) {
    return NextResponse.json(
      {
        error:
          "Email delivery is not configured yet. Set SMTP_USER and SMTP_PASS in your environment.",
      },
      { status: 503 },
    );
  }

  console.error(fallbackMessage, error);
  return NextResponse.json({ error: fallbackMessage }, { status: 500 });
}
