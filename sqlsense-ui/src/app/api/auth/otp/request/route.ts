import { NextRequest, NextResponse } from "next/server";
import {
  getFirstValidationMessage,
  otpRequestSchema,
} from "@/features/auth/validation";
import {
  isSameOriginRequest,
  readJsonBodyWithLimit,
} from "@/lib/auth/origin";
import { issueEmailOtp } from "@/lib/auth/otp";
import {
  checkRateLimit,
  getClientIp,
  rateLimitResponse,
} from "@/lib/auth/rateLimit";
import { serverErrorResponse } from "@/lib/auth/responses";
import { getRequestSession } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/db/mongoose";
import { isMailerConfigured, sendOtpEmail } from "@/lib/mail/mailer";
import { UserModel } from "@/models/User";

export async function POST(request: NextRequest) {
  try {
    if (!isSameOriginRequest(request)) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    const ipLimit = checkRateLimit(
      `otp-req:ip:${getClientIp(request)}`,
      8,
      15 * 60 * 1000,
    );
    if (!ipLimit.allowed) {
      return rateLimitResponse(ipLimit.retryAfterSeconds);
    }

    if (!isMailerConfigured()) {
      return NextResponse.json(
        {
          error:
            "Email delivery is not configured yet. Set SMTP_USER and SMTP_PASS in your environment.",
        },
        { status: 503 },
      );
    }

    const rawBody = await readJsonBodyWithLimit(request, 8 * 1024);
    if (!rawBody.ok) {
      return rawBody.response;
    }

    const parsed = otpRequestSchema.safeParse(rawBody.data);
    if (!parsed.success) {
      return NextResponse.json(
        { error: getFirstValidationMessage(parsed.error) },
        { status: 400 },
      );
    }

    const { purpose } = parsed.data;
    await connectToDatabase();

    if (purpose === "verify_email" || purpose === "delete_account") {
      const session = await getRequestSession(request);
      if (!session) {
        return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
      }

      const userLimit = checkRateLimit(
        `otp-req:user:${purpose}:${session.id}`,
        4,
        15 * 60 * 1000,
      );
      if (!userLimit.allowed) {
        return rateLimitResponse(userLimit.retryAfterSeconds);
      }

      const user = await UserModel.findById(session.id).lean();
      if (!user) {
        return NextResponse.json({ error: "Account not found." }, { status: 404 });
      }

      if (purpose === "verify_email" && user.emailVerified) {
        return NextResponse.json(
          { error: "Your email address is already verified." },
          { status: 400 },
        );
      }

      const { code } = await issueEmailOtp(user.email, purpose);
      await sendOtpEmail(user.email, user.fullName, code, purpose);

      return NextResponse.json(
        {
          ok: true,
          message: `A 6-digit verification code was sent to ${user.email}.`,
        },
        { status: 200 },
      );
    }

    const targetEmail = parsed.data.email;
    if (!targetEmail) {
      return NextResponse.json(
        { error: "Email address is required." },
        { status: 400 },
      );
    }

    const emailLimit = checkRateLimit(
      `otp-req:email:${purpose}:${targetEmail}`,
      3,
      15 * 60 * 1000,
    );
    if (!emailLimit.allowed) {
      return rateLimitResponse(emailLimit.retryAfterSeconds);
    }

    const existing = await UserModel.findOne({ email: targetEmail }).lean();
    if (existing) {
      const { code } = await issueEmailOtp(existing.email, purpose);
      await sendOtpEmail(existing.email, existing.fullName, code, purpose);
    }

    return NextResponse.json(
      {
        ok: true,
        message:
          "If an account exists for that email, a 6-digit verification code has been sent.",
      },
      { status: 200 },
    );
  } catch (error: unknown) {
    return serverErrorResponse(
      error,
      "Unable to send verification code. Please try again.",
    );
  }
}
