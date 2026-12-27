import crypto from "node:crypto";
import { getAuthSecret } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/db/mongoose";
import { OtpPurpose, OtpTokenModel } from "@/models/OtpToken";

const OTP_TTL_MS = 10 * 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;

export function generateSixDigitOtp(): string {
  return String(crypto.randomInt(100000, 1000000));
}

export function hashOtpCode(
  email: string,
  purpose: OtpPurpose,
  code: string,
): string {
  return crypto
    .createHmac("sha256", getAuthSecret())
    .update(`${purpose}:${email.trim().toLowerCase()}:${code.trim()}`)
    .digest("hex");
}

function safeEqualHex(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Issues a single-use 6-digit OTP stored as an HMAC-SHA256 hash with a 10-minute TTL.
 */
export async function issueEmailOtp(
  email: string,
  purpose: OtpPurpose,
): Promise<{ code: string; expiresInMinutes: number }> {
  await connectToDatabase();
  const normalizedEmail = email.trim().toLowerCase();
  const code = generateSixDigitOtp();
  const codeHash = hashOtpCode(normalizedEmail, purpose, code);
  const expiresAt = new Date(Date.now() + OTP_TTL_MS);

  await OtpTokenModel.deleteMany({ email: normalizedEmail, purpose });
  await OtpTokenModel.create({
    email: normalizedEmail,
    purpose,
    codeHash,
    attempts: 0,
    expiresAt,
  });

  return { code, expiresInMinutes: 10 };
}

/**
 * Verifies a 6-digit OTP in constant time, enforcing attempt limits and one-time consumption.
 */
export async function verifyEmailOtp(
  email: string,
  purpose: OtpPurpose,
  code: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const trimmedCode = code.trim();
  if (!/^\d{6}$/.test(trimmedCode)) {
    return { ok: false, error: "Please enter a valid 6-digit code." };
  }

  await connectToDatabase();
  const normalizedEmail = email.trim().toLowerCase();
  const tokenDoc = await OtpTokenModel.findOne({
    email: normalizedEmail,
    purpose,
  });

  if (!tokenDoc || tokenDoc.expiresAt.getTime() <= Date.now()) {
    if (tokenDoc) {
      await OtpTokenModel.deleteOne({ _id: tokenDoc._id });
    }
    return {
      ok: false,
      error: "Verification code is invalid or has expired. Please request a new code.",
    };
  }

  if (tokenDoc.attempts >= MAX_OTP_ATTEMPTS) {
    await OtpTokenModel.deleteOne({ _id: tokenDoc._id });
    return {
      ok: false,
      error: "Too many incorrect attempts. Please request a new verification code.",
    };
  }

  const expectedHash = hashOtpCode(normalizedEmail, purpose, trimmedCode);
  if (!safeEqualHex(tokenDoc.codeHash, expectedHash)) {
    const nextAttempts = tokenDoc.attempts + 1;
    if (nextAttempts >= MAX_OTP_ATTEMPTS) {
      await OtpTokenModel.deleteOne({ _id: tokenDoc._id });
      return {
        ok: false,
        error: "Too many incorrect attempts. Please request a new verification code.",
      };
    }
    await OtpTokenModel.updateOne(
      { _id: tokenDoc._id },
      { $set: { attempts: nextAttempts } },
    );
    return {
      ok: false,
      error: "Incorrect verification code. Please check the code and try again.",
    };
  }

  await OtpTokenModel.deleteOne({ _id: tokenDoc._id });
  return { ok: true };
}
