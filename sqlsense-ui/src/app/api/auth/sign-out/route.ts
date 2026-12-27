import { NextRequest, NextResponse } from "next/server";
import { isSameOriginRequest, isSecureRequest } from "@/lib/auth/origin";
import {
  checkRateLimit,
  getClientIp,
  rateLimitResponse,
} from "@/lib/auth/rateLimit";
import { clearSessionCookie } from "@/lib/auth/session";

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const ipLimit = checkRateLimit(
    `sign-out:ip:${getClientIp(request)}`,
    30,
    60 * 1000,
  );
  if (!ipLimit.allowed) {
    return rateLimitResponse(ipLimit.retryAfterSeconds);
  }

  const response = NextResponse.json({ ok: true }, { status: 200 });
  clearSessionCookie(response, isSecureRequest(request));
  return response;
}
