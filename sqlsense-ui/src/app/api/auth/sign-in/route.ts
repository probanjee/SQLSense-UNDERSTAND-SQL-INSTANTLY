import { NextRequest, NextResponse } from "next/server";
import {
  getFirstValidationMessage,
  signInSchema,
} from "@/features/auth/validation";
import { isSecureRequest } from "@/lib/auth/origin";
import { verifyPassword } from "@/lib/auth/password";
import {
  checkRateLimit,
  getClientIp,
  rateLimitResponse,
} from "@/lib/auth/rateLimit";
import { serverErrorResponse } from "@/lib/auth/responses";
import { createSessionToken, setSessionCookie } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/db/mongoose";
import { UserModel } from "@/models/User";

export async function POST(request: NextRequest) {
  try {
    const ipLimit = checkRateLimit(
      `sign-in:ip:${getClientIp(request)}`,
      20,
      15 * 60 * 1000,
    );
    if (!ipLimit.allowed) {
      return rateLimitResponse(ipLimit.retryAfterSeconds);
    }

    const body: unknown = await request.json().catch(() => null);
    const parsed = signInSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: getFirstValidationMessage(parsed.error) },
        { status: 400 },
      );
    }

    const emailLimit = checkRateLimit(
      `sign-in:email:${parsed.data.email}`,
      10,
      15 * 60 * 1000,
    );
    if (!emailLimit.allowed) {
      return rateLimitResponse(emailLimit.retryAfterSeconds);
    }

    await connectToDatabase();

    const existing = await UserModel.findOne({ email: parsed.data.email });
    if (!existing || !existing.passwordHash) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 },
      );
    }

    const isValid = await verifyPassword(
      parsed.data.password,
      existing.passwordHash,
    );
    if (!isValid) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 },
      );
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
    return serverErrorResponse(error, "Unable to sign in. Please try again.");
  }
}
