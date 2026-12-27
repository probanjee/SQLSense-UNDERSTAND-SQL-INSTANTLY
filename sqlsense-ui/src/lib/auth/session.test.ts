import { describe, expect, it, beforeEach, afterEach } from "vitest";
import { NextRequest } from "next/server";
import { getOAuthErrorMessage, getOAuthStartPath } from "../../features/auth/oauthClient";
import { isSecureRequest } from "./origin";
import { checkRateLimit, resetRateLimitsForTest } from "./rateLimit";
import {
  AuthConfigError,
  createSessionToken,
  verifySessionToken,
} from "./session";

describe("session and OAuth helpers", () => {
  const originalSecret = process.env.AUTH_SECRET;

  beforeEach(() => {
    process.env.AUTH_SECRET = "test-secret-key-with-at-least-32-chars";
  });

  afterEach(() => {
    if (originalSecret === undefined) {
      delete process.env.AUTH_SECRET;
    } else {
      process.env.AUTH_SECRET = originalSecret;
    }
  });

  it("signs and verifies a session JWT", async () => {
    const token = await createSessionToken({
      id: "507f1f77bcf86cd799439011",
      email: "learner@example.com",
      fullName: "SQL Learner",
    });

    const user = await verifySessionToken(token);
    expect(user).toEqual({
      id: "507f1f77bcf86cd799439011",
      email: "learner@example.com",
      fullName: "SQL Learner",
    });
  });

  it("rejects tampered session tokens", async () => {
    const token = await createSessionToken({
      id: "507f1f77bcf86cd799439011",
      email: "learner@example.com",
      fullName: "SQL Learner",
    });

    const tampered = `${token.slice(0, -4)}xxxx`;
    expect(await verifySessionToken(tampered)).toBeNull();
  });

  it("throws AuthConfigError when AUTH_SECRET is missing", async () => {
    delete process.env.AUTH_SECRET;

    await expect(
      createSessionToken({
        id: "507f1f77bcf86cd799439011",
        email: "learner@example.com",
        fullName: "SQL Learner",
      }),
    ).rejects.toThrow(AuthConfigError);
  });

  it("resolves safe OAuth messages and start paths", () => {
    expect(getOAuthStartPath("github")).toBe("/api/auth/oauth/github");
    expect(getOAuthStartPath("google")).toBe("/api/auth/oauth/google");
    expect(getOAuthErrorMessage("cancelled")).toBe("Sign-in was cancelled.");
    expect(getOAuthErrorMessage("password_account_exists")).toContain(
      "email/password account",
    );
    expect(getOAuthErrorMessage("unknown_code")).toBe(
      "Unable to complete OAuth sign-in. Please try again.",
    );
    expect(getOAuthErrorMessage(null)).toBeNull();
  });

  it("sets Secure cookies only on HTTPS requests even in production mode", () => {
    const httpReq = new NextRequest("http://localhost:3000/api/auth/sign-in");
    expect(isSecureRequest(httpReq)).toBe(false);

    const proxiedHttpsReq = new NextRequest(
      "http://localhost:3000/api/auth/sign-in",
      {
        headers: { "x-forwarded-proto": "https" },
      },
    );
    expect(isSecureRequest(proxiedHttpsReq)).toBe(true);
  });

  it("enforces fixed-window rate limits and resets cleanly after window expiry", () => {
    resetRateLimitsForTest();
    const start = 1_000_000;
    expect(checkRateLimit("k", 2, 10_000, start).allowed).toBe(true);
    expect(checkRateLimit("k", 2, 10_000, start + 100).allowed).toBe(true);
    const blocked = checkRateLimit("k", 2, 10_000, start + 200);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThanOrEqual(1);
    expect(checkRateLimit("k", 2, 10_000, start + 10_001).allowed).toBe(true);
  });
});
