import { NextRequest, NextResponse } from "next/server";
import {
  getFirstValidationMessage,
  otpEmailVerifySchema,
  otpSignInVerifySchema,
} from "@/features/auth/validation";
import {
  isSameOriginRequest,
  isSecureRequest,
  readJsonBodyWithLimit,
} from "@/lib/auth/origin";
import { verifyEmailOtp } from "@/lib/auth/otp";
import {
  checkRateLimit,
  getClientIp,
  rateLimitResponse,
} from "@/lib/auth/rateLimit";
import { serverErrorResponse } from "@/lib/auth/responses";
import {
  createSessionToken,
  getRequestSession,
  setSessionCookie,
} from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/db/mongoose";
import { UserModel } from "@/models/User";

export async function POST(request: NextRequest) {
  try {
    if (!isSameOriginRequest(request)) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    const ipLimit = checkRateLimit(
      `otp-verify:ip:${getClientIp(request)}`,
      15,
      15 * 60 * 1000,
    );
    if (!ipLimit.allowed) {
      return rateLimitResponse(ipLimit.retryAfterSeconds);
    }

    const rawBody = await readJsonBodyWithLimit(request, 8 * 1024);
    if (!rawBody.ok) {
      return rawBody.response;
    }

    const payload = rawBody.data as { purpose?: string } | null;
    const purpose = payload?.purpose || "sign_in";

    if (purpose === "verify_email") {
      const session = await getRequestSession(request);
      if (!session) {
        return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
      }

      const parsed = otpEmailVerifySchema.safeParse(rawBody.data);
      if (!parsed.success) {
        return NextResponse.json(
          { error: getFirstValidationMessage(parsed.error) },
          { status: 400 },
        );
      }

      const check = await verifyEmailOtp(
        session.email,
        "verify_email",
        parsed.data.code,
      );
      if (!check.ok) {
        return NextResponse.json({ error: check.error }, { status: 400 });
      }

      await connectToDatabase();
      await UserModel.updateOne(
        { _id: session.id },
        { $set: { emailVerified: true } },
      );

      return NextResponse.json({ ok: true, emailVerified: true }, { status: 200 });
    }

    if (purpose !== "sign_in") {
      return NextResponse.json(
        { error: "Invalid OTP verification purpose." },
        { status: 400 },
      );
    }

    const parsed = otpSignInVerifySchema.safeParse(rawBody.data);
    if (!parsed.success) {
      return NextResponse.json(
        { error: getFirstValidationMessage(parsed.error) },
        { status: 400 },
      );
    }

    const emailLimit = checkRateLimit(
      `otp-verify:email:${parsed.data.email}`,
      10,
      15 * 60 * 1000,
    );
    if (!emailLimit.allowed) {
      return rateLimitResponse(emailLimit.retryAfterSeconds);
    }

    const check = await verifyEmailOtp(
      parsed.data.email,
      "sign_in",
      parsed.data.code,
    );
    if (!check.ok) {
      return NextResponse.json({ error: check.error }, { status: 400 });
    }

    await connectToDatabase();
    const existing = await UserModel.findOne({ email: parsed.data.email });
    if (!existing) {
      return NextResponse.json(
        { error: "Verification code is invalid or has expired." },
        { status: 400 },
      );
    }

    if (!existing.emailVerified) {
      existing.emailVerified = true;
      await existing.save();
    }

    const user = {
      id: existing._id.toString(),
      email: existing.email,
      fullName: existing.fullName,
    };

    const token = await createSessionToken(user);
    const response = NextResponse.json({ user }, { status: 200 });
    setSessionCookie(response, token, isSecureRequest(request));
    return response;
  } catch (error: unknown) {
    return serverErrorResponse(
      error,
      "Unable to verify code. Please try again.",
    );
  }
}
