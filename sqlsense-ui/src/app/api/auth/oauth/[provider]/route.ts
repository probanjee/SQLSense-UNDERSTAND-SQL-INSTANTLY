import { NextRequest, NextResponse } from "next/server";
import {
  isSupportedOAuthProvider,
  mapOAuthRouteError,
  setOAuthStateCookie,
  startOAuthFlow,
} from "@/lib/auth/oauth";
import { getRequestOrigin, isSecureRequest } from "@/lib/auth/origin";
import {
  checkRateLimit,
  getClientIp,
  rateLimitResponse,
} from "@/lib/auth/rateLimit";
import { isMongoConfigured } from "@/lib/db/mongoose";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ provider: string }> },
) {
  const ipLimit = checkRateLimit(
    `oauth-start:ip:${getClientIp(request)}`,
    20,
    10 * 60 * 1000,
  );
  if (!ipLimit.allowed) {
    return rateLimitResponse(ipLimit.retryAfterSeconds);
  }

  const origin = getRequestOrigin(request);
  const { provider } = await context.params;

  if (!isSupportedOAuthProvider(provider)) {
    return NextResponse.redirect(
      new URL("/sign-in?oauth_error=provider_disabled", origin),
    );
  }

  if (!isMongoConfigured()) {
    return NextResponse.redirect(
      new URL("/sign-in?oauth_error=not_configured", origin),
    );
  }

  try {
    const { authorizeUrl, stateCookieToken } = await startOAuthFlow(
      provider,
      origin,
    );
    const response = NextResponse.redirect(authorizeUrl);
    setOAuthStateCookie(response, stateCookieToken, isSecureRequest(request));
    return response;
  } catch (error: unknown) {
    const code = mapOAuthRouteError(error);
    return NextResponse.redirect(
      new URL(`/sign-in?oauth_error=${code}`, origin),
    );
  }
}
