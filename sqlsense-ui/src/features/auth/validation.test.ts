import { describe, expect, it } from "vitest";
import {
  checkPasswordRequirements,
  getSafeAuthErrorMessage,
  passwordResetSchema,
  signInSchema,
  signUpSchema,
} from "./validation";

describe("authentication validation", () => {
  it("rejects an invalid sign-in email", () => {
    expect(
      signInSchema.safeParse({
        email: "not-an-email",
        password: "password",
      }).success,
    ).toBe(false);
  });

  it("requires matching sign-up passwords meeting complexity rules", () => {
    expect(
      signUpSchema.safeParse({
        fullName: "Abc Xyz",
        email: "qa@example.com",
        password: "short",
        confirmPassword: "different",
        terms: true,
      }).success,
    ).toBe(false);

    // Rejects missing uppercase, lowercase, digit, or special character
    for (const weak of [
      "alllowercase1@",
      "ALLUPPERCASE1@",
      "NoDigitsHere@",
      "NoSpecialChar1",
      "Sh0rt@",
    ]) {
      expect(
        signUpSchema.safeParse({
          fullName: "Abc Xyz",
          email: "qa@example.com",
          password: weak,
          confirmPassword: weak,
          terms: true,
        }).success,
      ).toBe(false);
    }

    expect(
      signUpSchema.safeParse({
        fullName: "Abc Xyz",
        email: "qa@example.com",
        password: "SqlSense@2026",
        confirmPassword: "SqlSense@2026",
        terms: true,
      }).success,
    ).toBe(true);

    expect(
      passwordResetSchema.safeParse({
        email: "qa@example.com",
        code: "123456",
        newPassword: "ResetPass#99",
      }).success,
    ).toBe(true);

    const report = checkPasswordRequirements("Abc123*z");
    expect(report.every(r => r.met)).toBe(true);
  });

  it("maps provider details to a safe public message", () => {
    expect(
      getSafeAuthErrorMessage(
        new Error("Invalid login credentials"),
        "Unable to sign in.",
      ),
    ).toBe("Invalid email or password.");
  });
});
