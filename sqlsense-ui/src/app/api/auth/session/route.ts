import { NextRequest, NextResponse } from "next/server";
import {
  checkRateLimit,
  getClientIp,
  rateLimitResponse,
} from "@/lib/auth/rateLimit";
import { getRequestSession } from "@/lib/auth/session";

export async function GET(request: NextRequest) {
  const ipLimit = checkRateLimit(
    `session:ip:${getClientIp(request)}`,
    120,
    60 * 1000,
  );
  if (!ipLimit.allowed) {
    return rateLimitResponse(ipLimit.retryAfterSeconds);
  }

  const user = await getRequestSession(request);
  return NextResponse.json({ user }, { status: 200 });
}
