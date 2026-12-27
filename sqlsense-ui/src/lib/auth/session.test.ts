import { describe, expect, it, beforeEach, afterEach } from "vitest";
import { NextRequest } from "next/server";
import { getOAuthErrorMessage, getOAuthStartPath } from "../../features/auth/oauthClient";
import {
  isSameOriginRequest,
  isSecureRequest,
  readJsonBodyWithLimit,
} from "./origin";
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

  it("blocks cross-site CSRF origins/Sec-Fetch-Site and enforces JSON body limits", async () => {
    const okReq = new NextRequest("https://sqlsense.test/api/queries", {
      method: "POST",
      headers: {
        origin: "https://sqlsense.test",
        "sec-fetch-site": "same-origin",
      },
    });
    expect(isSameOriginRequest(okReq)).toBe(true);

    const crossSiteReq = new NextRequest("https://sqlsense.test/api/queries", {
      method: "POST",
      headers: { "sec-fetch-site": "cross-site" },
    });
    expect(isSameOriginRequest(crossSiteReq)).toBe(false);

    const evilOriginReq = new NextRequest("https://sqlsense.test/api/queries", {
      method: "POST",
      headers: { origin: "https://evil.example" },
    });
    expect(isSameOriginRequest(evilOriginReq)).toBe(false);

    const badMimeReq = new NextRequest("https://sqlsense.test/api/auth/sign-in", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: "email=a@b.com",
    });
    const mimeRes = await readJsonBodyWithLimit(badMimeReq, 1024);
    expect(mimeRes.ok).toBe(false);
    if (!mimeRes.ok) expect(mimeRes.response.status).toBe(415);

    const hugeReq = new NextRequest("https://sqlsense.test/api/auth/sign-in", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ data: "x".repeat(2000) }),
    });
    const hugeRes = await readJsonBodyWithLimit(hugeReq, 256);
    expect(hugeRes.ok).toBe(false);
    if (!hugeRes.ok) expect(hugeRes.response.status).toBe(413);

    const validReq = new NextRequest("https://sqlsense.test/api/auth/sign-in", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ok: true }),
    });
    const validRes = await readJsonBodyWithLimit(validReq, 1024);
    expect(validRes.ok).toBe(true);
  });
});
