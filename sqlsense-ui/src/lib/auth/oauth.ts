import crypto from "node:crypto";
import { SignJWT, jwtVerify } from "jose";
import { NextResponse } from "next/server";
import { AuthConfigError, getAuthSecret, SessionUser } from "@/lib/auth/session";
import { connectToDatabase, DatabaseConfigError } from "@/lib/db/mongoose";
import { sendWelcomeEmailSafe } from "@/lib/mail/mailer";
import { UserModel } from "@/models/User";

export type OAuthProvider = "github" | "google";

export type OAuthErrorCode =
  | "cancelled"
  | "email_required"
  | "password_account_exists"
  | "provider_disabled"
  | "not_configured"
  | "oauth_failed";

export const OAUTH_STATE_COOKIE = "sqlsense_oauth_state";
const OAUTH_STATE_TTL_SECONDS = 600;

export class OAuthFlowError extends Error {
  constructor(public readonly code: OAuthErrorCode) {
    super(code);
    this.name = "OAuthFlowError";
  }
}

interface ProviderDefinition {
  authorizeUrl: string;
  tokenUrl: string;
  scopes: string;
  extraAuthParams?: Record<string, string>;
  clientIdEnv: string;
  clientSecretEnv: string;
  userIdField: "githubId" | "googleId";
}

const PROVIDER_DEFINITIONS: Record<OAuthProvider, ProviderDefinition> = {
  github: {
    authorizeUrl: "https://github.com/login/oauth/authorize",
    tokenUrl: "https://github.com/login/oauth/access_token",
    scopes: "read:user user:email",
    clientIdEnv: "GITHUB_CLIENT_ID",
    clientSecretEnv: "GITHUB_CLIENT_SECRET",
    userIdField: "githubId",
  },
  google: {
    authorizeUrl: "https://accounts.google.com/o/oauth2/v2/auth",
    tokenUrl: "https://oauth2.googleapis.com/token",
    scopes: "openid email profile",
    extraAuthParams: {
      prompt: "select_account",
      access_type: "online",
    },
    clientIdEnv: "GOOGLE_CLIENT_ID",
    clientSecretEnv: "GOOGLE_CLIENT_SECRET",
    userIdField: "googleId",
  },
};

export interface OAuthProfile {
  providerUserId: string;
  email: string;
  fullName: string;
  avatarUrl?: string;
}

/** Type guard checking whether a route param is a supported OAuth provider. */
export function isSupportedOAuthProvider(
  value: string,
): value is OAuthProvider {
  return value === "github" || value === "google";
}

function getProviderCredentials(provider: OAuthProvider): {
  clientId: string;
  clientSecret: string;
  definition: ProviderDefinition;
} {
  const definition = PROVIDER_DEFINITIONS[provider];
  const clientId = process.env[definition.clientIdEnv]?.trim() || "";
  const clientSecret = process.env[definition.clientSecretEnv]?.trim() || "";

  if (!clientId || !clientSecret) {
    throw new OAuthFlowError("provider_disabled");
  }

  return { clientId, clientSecret, definition };
}

function generatePkcePair(): { codeVerifier: string; codeChallenge: string } {
  const codeVerifier = crypto.randomBytes(32).toString("base64url");
  const codeChallenge = crypto
    .createHash("sha256")
    .update(codeVerifier)
    .digest("base64url");
  return { codeVerifier, codeChallenge };
}

function safeEqualStrings(a: string, b: string): boolean {
  const aBuf = Buffer.from(a, "utf8");
  const bBuf = Buffer.from(b, "utf8");
  if (aBuf.length !== bBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(aBuf, bBuf);
}

/**
 * Creates a signed OAuth state token and authorization redirect URL for GitHub or Google.
 */
export async function startOAuthFlow(
  provider: OAuthProvider,
  origin: string,
): Promise<{ authorizeUrl: string; stateCookieToken: string }> {
  const { clientId, definition } = getProviderCredentials(provider);
  const state = crypto.randomBytes(32).toString("hex");
  const { codeVerifier, codeChallenge } = generatePkcePair();
  const redirectUri = `${origin}/api/auth/callback/${provider}`;

  const stateCookieToken = await new SignJWT({
    state,
    codeVerifier,
    provider,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${OAUTH_STATE_TTL_SECONDS}s`)
    .sign(getAuthSecret());

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: definition.scopes,
    state,
    code_challenge: codeChallenge,
    code_challenge_method: "S256",
    ...(definition.extraAuthParams ?? {}),
  });

  return {
    authorizeUrl: `${definition.authorizeUrl}?${params.toString()}`,
    stateCookieToken,
  };
}

/** Sets the short-lived signed OAuth state cookie on a redirect response. */
export function setOAuthStateCookie(
  response: NextResponse,
  token: string,
  secure: boolean,
): void {
  response.cookies.set({
    name: OAUTH_STATE_COOKIE,
    value: token,
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: OAUTH_STATE_TTL_SECONDS,
    secure,
  });
}

/** Clears the OAuth state cookie after callback processing. */
export function clearOAuthStateCookie(
  response: NextResponse,
  secure: boolean,
): void {
  response.cookies.set({
    name: OAUTH_STATE_COOKIE,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
    secure,
  });
}

/**
 * Verifies the signed OAuth state cookie against the provider and returned state query param.
 */
export async function verifyOAuthState(
  cookieToken: string | undefined,
  expectedProvider: OAuthProvider,
  returnedState: string | null,
): Promise<{ codeVerifier: string }> {
  if (!cookieToken || !returnedState) {
    throw new OAuthFlowError("oauth_failed");
  }

  try {
    const { payload } = await jwtVerify(cookieToken, getAuthSecret());
    if (
      payload.provider !== expectedProvider ||
      typeof payload.state !== "string" ||
      typeof payload.codeVerifier !== "string" ||
      !safeEqualStrings(payload.state, returnedState)
    ) {
      throw new OAuthFlowError("oauth_failed");
    }
    return { codeVerifier: payload.codeVerifier };
  } catch (error) {
    if (error instanceof OAuthFlowError) {
      throw error;
    }
    throw new OAuthFlowError("oauth_failed");
  }
}

async function fetchGitHubProfile(accessToken: string): Promise<OAuthProfile> {
  const headers = {
    Authorization: `Bearer ${accessToken}`,
    Accept: "application/vnd.github+json",
    "User-Agent": "SQLSense",
  };

  const [userRes, emailsRes] = await Promise.all([
    fetch("https://api.github.com/user", { headers, cache: "no-store" }),
    fetch("https://api.github.com/user/emails", { headers, cache: "no-store" }),
  ]);

  if (!userRes.ok || !emailsRes.ok) {
    throw new OAuthFlowError("oauth_failed");
  }

  const user = (await userRes.json()) as {
    id?: number | string;
    name?: string | null;
    login?: string;
    avatar_url?: string;
  };
  const emails = (await emailsRes.json()) as Array<{
    email: string;
    primary: boolean;
    verified: boolean;
  }>;

  const verifiedEmail =
    emails.find(entry => entry.primary && entry.verified)?.email ||
    emails.find(entry => entry.verified)?.email;

  if (!user.id || !verifiedEmail) {
    throw new OAuthFlowError("email_required");
  }

  return {
    providerUserId: String(user.id),
    email: verifiedEmail.toLowerCase(),
    fullName:
      (user.name || user.login || verifiedEmail.split("@")[0]).slice(0, 100),
    avatarUrl: user.avatar_url,
  };
}

async function fetchGoogleProfile(accessToken: string): Promise<OAuthProfile> {
  const res = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    cache: "no-store",
  });

  if (!res.ok) {
    throw new OAuthFlowError("oauth_failed");
  }

  const profile = (await res.json()) as {
    sub?: string;
    email?: string;
    email_verified?: boolean;
    name?: string;
    picture?: string;
  };

  if (!profile.sub || !profile.email || profile.email_verified !== true) {
    throw new OAuthFlowError("email_required");
  }

  return {
    providerUserId: profile.sub,
    email: profile.email.toLowerCase(),
    fullName: (profile.name || profile.email.split("@")[0]).slice(0, 100),
    avatarUrl: profile.picture,
  };
}

/**
 * Exchanges the OAuth authorization code for an access token and verified user profile.
 */
export async function exchangeCodeForProfile(
  provider: OAuthProvider,
  code: string,
  codeVerifier: string,
  origin: string,
): Promise<OAuthProfile> {
  const { clientId, clientSecret, definition } = getProviderCredentials(provider);
  const redirectUri = `${origin}/api/auth/callback/${provider}`;

  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    code,
    code_verifier: codeVerifier,
    redirect_uri: redirectUri,
    grant_type: "authorization_code",
  });

  const tokenRes = await fetch(definition.tokenUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json",
    },
    body: body.toString(),
    cache: "no-store",
  });

  if (!tokenRes.ok) {
    throw new OAuthFlowError("oauth_failed");
  }

  const tokenPayload = (await tokenRes.json()) as {
    access_token?: string;
    error?: string;
  };

  if (!tokenPayload.access_token || tokenPayload.error) {
    throw new OAuthFlowError("oauth_failed");
  }

  if (provider === "github") {
    return await fetchGitHubProfile(tokenPayload.access_token);
  }
  return await fetchGoogleProfile(tokenPayload.access_token);
}

/**
 * Finds or creates a MongoDB User document for a verified OAuth profile.
 */
export async function upsertOAuthUser(
  provider: OAuthProvider,
  profile: OAuthProfile,
): Promise<SessionUser> {
  await connectToDatabase();

  const { userIdField } = PROVIDER_DEFINITIONS[provider];
  const email = profile.email.toLowerCase();

  let user = await UserModel.findOne({
    $or: [{ [userIdField]: profile.providerUserId }, { email }],
  });

  if (user) {
    const existingProviderId = user[userIdField];
    if (existingProviderId && existingProviderId !== profile.providerUserId) {
      throw new OAuthFlowError("oauth_failed");
    }

    if (!existingProviderId && user.passwordHash && !user.emailVerified) {
      throw new OAuthFlowError("password_account_exists");
    }

    let changed = false;
    if (!existingProviderId) {
      user[userIdField] = profile.providerUserId;
      changed = true;
    }
    if (!user.emailVerified) {
      user.emailVerified = true;
      changed = true;
    }
    if (!user.fullName && profile.fullName) {
      user.fullName = profile.fullName;
      changed = true;
    }
    if (!user.avatarUrl && profile.avatarUrl) {
      user.avatarUrl = profile.avatarUrl;
      changed = true;
    }
    if (changed) {
      await user.save();
    }
  } else {
    user = await UserModel.create({
      email,
      fullName: profile.fullName,
      emailVerified: true,
      [userIdField]: profile.providerUserId,
      avatarUrl: profile.avatarUrl,
    });
    void sendWelcomeEmailSafe(user.email, user.fullName);
  }

  return {
    id: user._id.toString(),
    email: user.email,
    fullName: user.fullName,
  };
}

/** Converts an OAuth route error into a fixed OAuthErrorCode. */
export function mapOAuthRouteError(error: unknown): OAuthErrorCode {
  if (error instanceof OAuthFlowError) {
    return error.code;
  }
  if (error instanceof AuthConfigError || error instanceof DatabaseConfigError) {
    return "not_configured";
  }
  return "oauth_failed";
}
