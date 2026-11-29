import { SignJWT, jwtVerify } from "jose";
import { NextRequest, NextResponse } from "next/server";

export const SESSION_COOKIE_NAME = "sqlsense_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;

export interface SessionUser {
  id: string;
  email: string;
  fullName: string;
}

/** Error thrown when AUTH_SECRET is missing, too short, or still a placeholder. */
export class AuthConfigError extends Error {
  constructor(message = "AUTH_SECRET is not configured.") {
    super(message);
    this.name = "AuthConfigError";
  }
}

/** Returns the UTF-8 secret key used to sign and verify session and OAuth state tokens. */
export function getAuthSecret(): Uint8Array {
  const secret = process.env.AUTH_SECRET?.trim() || "";
  if (
    !secret ||
    secret.length < 16 ||
    secret === "replace-with-a-long-random-secret"
  ) {
    throw new AuthConfigError();
  }
  return new TextEncoder().encode(secret);
}

/** Signs a 7-day JWT session token for the given user. */
export async function createSessionToken(user: SessionUser): Promise<string> {
  return await new SignJWT({
    email: user.email,
    fullName: user.fullName,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(getAuthSecret());
}

/** Verifies a session JWT and returns the authenticated user payload, or null if invalid. */
export async function verifySessionToken(
  token: string,
): Promise<SessionUser | null> {
  try {
    const { payload } = await jwtVerify(token, getAuthSecret());
    if (
      typeof payload.sub !== "string" ||
      typeof payload.email !== "string" ||
      typeof payload.fullName !== "string"
    ) {
      return null;
    }
    return {
      id: payload.sub,
      email: payload.email,
      fullName: payload.fullName,
    };
  } catch {
    return null;
  }
}

/** Reads and verifies the current session user from an incoming request's cookies. */
export async function getRequestSession(
  request: NextRequest,
): Promise<SessionUser | null> {
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return await verifySessionToken(token);
}

/** Attaches the signed HttpOnly session cookie to a response. */
export function setSessionCookie(
  response: NextResponse,
  token: string,
  secure: boolean,
): void {
  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: token,
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
    secure,
  });
}

/** Clears the session cookie on a response. */
export function clearSessionCookie(
  response: NextResponse,
  secure: boolean,
): void {
  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
    secure,
  });
}
