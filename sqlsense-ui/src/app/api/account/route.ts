import { NextRequest, NextResponse } from "next/server";
import {
  accountDeleteSchema,
  accountUpdateSchema,
  getFirstValidationMessage,
} from "@/features/auth/validation";
import {
  isSameOriginRequest,
  isSecureRequest,
  readJsonBodyWithLimit,
} from "@/lib/auth/origin";
import { verifyEmailOtp } from "@/lib/auth/otp";
import { verifyPassword } from "@/lib/auth/password";
import { checkRateLimit, rateLimitResponse } from "@/lib/auth/rateLimit";
import { serverErrorResponse } from "@/lib/auth/responses";
import {
  clearSessionCookie,
  createSessionToken,
  getRequestSession,
  setSessionCookie,
} from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/db/mongoose";
import {
  isMailerConfigured,
  sendAccountDeletedEmailSafe,
} from "@/lib/mail/mailer";
import { OtpTokenModel } from "@/models/OtpToken";
import { PracticeProgressModel } from "@/models/PracticeProgress";
import { SavedQueryModel } from "@/models/SavedQuery";
import { UserModel } from "@/models/User";

export async function GET(request: NextRequest) {
  try {
    const session = await getRequestSession(request);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const readLimit = checkRateLimit(
      `account:get:${session.id}`,
      60,
      60 * 1000,
    );
    if (!readLimit.allowed) {
      return rateLimitResponse(readLimit.retryAfterSeconds);
    }

    await connectToDatabase();
    const [user, savedCount, progressDoc] = await Promise.all([
      UserModel.findById(session.id).lean(),
      SavedQueryModel.countDocuments({ userId: session.id }),
      PracticeProgressModel.findOne({ userId: session.id }).lean(),
    ]);

    if (!user) {
      return NextResponse.json({ error: "Account not found." }, { status: 404 });
    }

    const linkedProviders: Array<"github" | "google"> = [];
    if (user.githubId) linkedProviders.push("github");
    if (user.googleId) linkedProviders.push("google");

    return NextResponse.json(
      {
        profile: {
          id: user._id.toString(),
          email: user.email,
          fullName: user.fullName,
          emailVerified: Boolean(user.emailVerified),
          phoneNumber: user.phoneNumber || "",
          hasPassword: Boolean(user.passwordHash),
          linkedProviders,
          createdAt:
            user.createdAt instanceof Date
              ? user.createdAt.toISOString()
              : String(user.createdAt),
        },
        stats: {
          savedCount,
          solvedPracticeCount: progressDoc?.solvedIds?.length ?? 0,
        },
        capabilities: {
          emailOtpEnabled: isMailerConfigured(),
          smsOtpEnabled: false,
        },
      },
      { status: 200 },
    );
  } catch (error: unknown) {
    return serverErrorResponse(
      error,
      "Unable to load account details. Please try again.",
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    if (!isSameOriginRequest(request)) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    const session = await getRequestSession(request);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const writeLimit = checkRateLimit(
      `account:patch:${session.id}`,
      20,
      60 * 1000,
    );
    if (!writeLimit.allowed) {
      return rateLimitResponse(writeLimit.retryAfterSeconds);
    }

    const rawBody = await readJsonBodyWithLimit(request, 8 * 1024);
    if (!rawBody.ok) {
      return rawBody.response;
    }

    const parsed = accountUpdateSchema.safeParse(rawBody.data);
    if (!parsed.success) {
      return NextResponse.json(
        { error: getFirstValidationMessage(parsed.error) },
        { status: 400 },
      );
    }

    await connectToDatabase();
    const user = await UserModel.findById(session.id);
    if (!user) {
      return NextResponse.json({ error: "Account not found." }, { status: 404 });
    }

    user.fullName = parsed.data.fullName;
    user.phoneNumber = parsed.data.phoneNumber || undefined;
    await user.save();

    const updatedSessionUser = {
      id: user._id.toString(),
      email: user.email,
      fullName: user.fullName,
    };

    const token = await createSessionToken(updatedSessionUser);
    const response = NextResponse.json(
      {
        profile: {
          fullName: user.fullName,
          phoneNumber: user.phoneNumber || "",
        },
        user: updatedSessionUser,
      },
      { status: 200 },
    );
    setSessionCookie(response, token, isSecureRequest(request));
    return response;
  } catch (error: unknown) {
    return serverErrorResponse(
      error,
      "Unable to update profile. Please try again.",
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    if (!isSameOriginRequest(request)) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    const session = await getRequestSession(request);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const delLimit = checkRateLimit(
      `account:delete:${session.id}`,
      5,
      15 * 60 * 1000,
    );
    if (!delLimit.allowed) {
      return rateLimitResponse(delLimit.retryAfterSeconds);
    }

    const rawBody = await readJsonBodyWithLimit(request, 8 * 1024);
    if (!rawBody.ok) {
      return rawBody.response;
    }

    const parsed = accountDeleteSchema.safeParse(rawBody.data);
    if (!parsed.success) {
      return NextResponse.json(
        { error: getFirstValidationMessage(parsed.error) },
        { status: 400 },
      );
    }

    await connectToDatabase();
    const user = await UserModel.findById(session.id);
    if (!user) {
      return NextResponse.json({ error: "Account not found." }, { status: 404 });
    }

    if (isMailerConfigured()) {
      if (!parsed.data.otpCode) {
        return NextResponse.json(
          { error: "Please request and enter the 6-digit deletion OTP code." },
          { status: 400 },
        );
      }
      const otpCheck = await verifyEmailOtp(
        user.email,
        "delete_account",
        parsed.data.otpCode,
      );
      if (!otpCheck.ok) {
        return NextResponse.json({ error: otpCheck.error }, { status: 400 });
      }
    } else if (user.passwordHash) {
      if (!parsed.data.password) {
        return NextResponse.json(
          { error: "Enter your password to confirm account deletion." },
          { status: 400 },
        );
      }
      const validPassword = await verifyPassword(
        parsed.data.password,
        user.passwordHash,
      );
      if (!validPassword) {
        return NextResponse.json(
          { error: "Incorrect password." },
          { status: 401 },
        );
      }
    }

    const targetEmail = user.email;
    const targetName = user.fullName;

    await Promise.all([
      SavedQueryModel.deleteMany({ userId: session.id }),
      PracticeProgressModel.deleteMany({ userId: session.id }),
      OtpTokenModel.deleteMany({ email: targetEmail }),
      UserModel.deleteOne({ _id: session.id }),
    ]);

    void sendAccountDeletedEmailSafe(targetEmail, targetName);

    const response = NextResponse.json(
      { ok: true, message: "Your account has been permanently deleted." },
      { status: 200 },
    );
    clearSessionCookie(response, isSecureRequest(request));
    return response;
  } catch (error: unknown) {
    return serverErrorResponse(
      error,
      "Unable to delete account. Please try again.",
    );
  }
}
