import { NextRequest, NextResponse } from "next/server";
import {
  getFirstValidationMessage,
  signUpApiSchema,
} from "@/features/auth/validation";
import {
  isSameOriginRequest,
  isSecureRequest,
  readJsonBodyWithLimit,
} from "@/lib/auth/origin";
import { hashPassword } from "@/lib/auth/password";
import {
  checkRateLimit,
  getClientIp,
  rateLimitResponse,
} from "@/lib/auth/rateLimit";
import { serverErrorResponse } from "@/lib/auth/responses";
import { createSessionToken, setSessionCookie } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/db/mongoose";
import { sendWelcomeEmailSafe } from "@/lib/mail/mailer";
import { UserModel } from "@/models/User";

export async function POST(request: NextRequest) {
  try {
    if (!isSameOriginRequest(request)) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    const ipLimit = checkRateLimit(
      `sign-up:ip:${getClientIp(request)}`,
      10,
      60 * 60 * 1000,
    );
    if (!ipLimit.allowed) {
      return rateLimitResponse(ipLimit.retryAfterSeconds);
    }

    const rawBody = await readJsonBodyWithLimit(request, 16 * 1024);
    if (!rawBody.ok) {
      return rawBody.response;
    }

    const parsed = signUpApiSchema.safeParse(rawBody.data);
    if (!parsed.success) {
      return NextResponse.json(
        { error: getFirstValidationMessage(parsed.error) },
        { status: 400 },
      );
    }

    await connectToDatabase();

    const existing = await UserModel.findOne({ email: parsed.data.email }).lean();
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 },
      );
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const created = await UserModel.create({
      email: parsed.data.email,
      fullName: parsed.data.fullName,
      emailVerified: false,
      passwordHash,
    });

    void sendWelcomeEmailSafe(created.email, created.fullName);

    const user = {
      id: created._id.toString(),
      email: created.email,
      fullName: created.fullName,
    };

    const token = await createSessionToken(user);
    const response = NextResponse.json({ user }, { status: 201 });
    setSessionCookie(response, token, isSecureRequest(request));
    return response;
  } catch (error: unknown) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code?: number }).code === 11000
    ) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 },
      );
    }
    return serverErrorResponse(
      error,
      "Unable to create the account. Please try again.",
    );
  }
}
