import { describe, expect, it, beforeEach, afterEach } from "vitest";
import { getOAuthErrorMessage, getOAuthStartPath } from "../../features/auth/oauthClient";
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
    expect(getOAuthErrorMessage("unknown_code")).toBe(
      "Unable to complete OAuth sign-in. Please try again.",
    );
    expect(getOAuthErrorMessage(null)).toBeNull();
  });
});
