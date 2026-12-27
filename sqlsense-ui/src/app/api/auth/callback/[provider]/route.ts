import { NextRequest, NextResponse } from "next/server";
import {
  clearOAuthStateCookie,
  exchangeCodeForProfile,
  isSupportedOAuthProvider,
  mapOAuthRouteError,
  OAUTH_STATE_COOKIE,
  upsertOAuthUser,
  verifyOAuthState,
} from "@/lib/auth/oauth";
import { getRequestOrigin, isSecureRequest } from "@/lib/auth/origin";
import {
  checkRateLimit,
  getClientIp,
  rateLimitResponse,
} from "@/lib/auth/rateLimit";
import { createSessionToken, setSessionCookie } from "@/lib/auth/session";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ provider: string }> },
) {
  const ipLimit = checkRateLimit(
    `oauth-cb:ip:${getClientIp(request)}`,
    30,
    10 * 60 * 1000,
  );
  if (!ipLimit.allowed) {
    return rateLimitResponse(ipLimit.retryAfterSeconds);
  }

  const origin = getRequestOrigin(request);
  const secure = isSecureRequest(request);
  const { provider } = await context.params;

  const redirectWithError = (code: string) => {
    const response = NextResponse.redirect(
      new URL(`/sign-in?oauth_error=${code}`, origin),
    );
    clearOAuthStateCookie(response, secure);
    return response;
  };

  if (!isSupportedOAuthProvider(provider)) {
    return redirectWithError("provider_disabled");
  }

  const providerError = request.nextUrl.searchParams.get("error");
  if (providerError) {
    return redirectWithError(
      providerError === "access_denied" ? "cancelled" : "oauth_failed",
    );
  }

  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state");
  const cookieToken = request.cookies.get(OAUTH_STATE_COOKIE)?.value;

  if (
    !code ||
    code.length > 2048 ||
    !state ||
    state.length > 256
  ) {
    return redirectWithError("oauth_failed");
  }

  try {
    const { codeVerifier } = await verifyOAuthState(
      cookieToken,
      provider,
      state,
    );
    const profile = await exchangeCodeForProfile(
      provider,
      code,
      codeVerifier,
      origin,
    );
    const user = await upsertOAuthUser(provider, profile);
    const sessionToken = await createSessionToken(user);

    const response = NextResponse.redirect(new URL("/dashboard", origin));
    clearOAuthStateCookie(response, secure);
    setSessionCookie(response, sessionToken, secure);
    return response;
  } catch (error: unknown) {
    return redirectWithError(mapOAuthRouteError(error));
  }
}
