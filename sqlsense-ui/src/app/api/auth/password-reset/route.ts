import { NextRequest, NextResponse } from "next/server";
import {
  getFirstValidationMessage,
  passwordResetSchema,
} from "@/features/auth/validation";
import {
  isSameOriginRequest,
  readJsonBodyWithLimit,
} from "@/lib/auth/origin";
import { verifyEmailOtp } from "@/lib/auth/otp";
import { hashPassword } from "@/lib/auth/password";
import {
  checkRateLimit,
  getClientIp,
  rateLimitResponse,
} from "@/lib/auth/rateLimit";
import { serverErrorResponse } from "@/lib/auth/responses";
import { connectToDatabase } from "@/lib/db/mongoose";
import { UserModel } from "@/models/User";

export async function POST(request: NextRequest) {
  try {
    if (!isSameOriginRequest(request)) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    const ipLimit = checkRateLimit(
      `pw-reset:ip:${getClientIp(request)}`,
      10,
      15 * 60 * 1000,
    );
    if (!ipLimit.allowed) {
      return rateLimitResponse(ipLimit.retryAfterSeconds);
    }

    const rawBody = await readJsonBodyWithLimit(request, 8 * 1024);
    if (!rawBody.ok) {
      return rawBody.response;
    }

    const parsed = passwordResetSchema.safeParse(rawBody.data);
    if (!parsed.success) {
      return NextResponse.json(
        { error: getFirstValidationMessage(parsed.error) },
        { status: 400 },
      );
    }

    const emailLimit = checkRateLimit(
      `pw-reset:email:${parsed.data.email}`,
      8,
      15 * 60 * 1000,
    );
    if (!emailLimit.allowed) {
      return rateLimitResponse(emailLimit.retryAfterSeconds);
    }

    const check = await verifyEmailOtp(
      parsed.data.email,
      "reset_password",
      parsed.data.code,
    );
    if (!check.ok) {
      return NextResponse.json({ error: check.error }, { status: 400 });
    }

    await connectToDatabase();
    const user = await UserModel.findOne({ email: parsed.data.email });
    if (!user) {
      return NextResponse.json(
        { error: "Unable to reset password for this email." },
        { status: 400 },
      );
    }

    user.passwordHash = await hashPassword(parsed.data.newPassword);
    user.emailVerified = true;
    await user.save();

    return NextResponse.json(
      { ok: true, message: "Password updated. You can now sign in." },
      { status: 200 },
    );
  } catch (error: unknown) {
    return serverErrorResponse(
      error,
      "Unable to reset password. Please try again.",
    );
  }
}
