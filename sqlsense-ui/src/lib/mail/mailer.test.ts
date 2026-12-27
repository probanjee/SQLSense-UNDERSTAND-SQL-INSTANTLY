import { afterEach, describe, expect, it, vi } from "vitest";
import {
  accountDeleteSchema,
  otpRequestSchema,
  otpSignInVerifySchema,
  phoneNumberSchema,
} from "../../features/auth/validation";
import { OTP_PURPOSES } from "../../models/OtpToken";
import { generateSixDigitOtp, hashOtpCode } from "../auth/otp";
import { isMailerConfigured } from "./mailer";
import {
  buildAccountDeletedEmail,
  buildOtpEmail,
  buildWelcomeEmail,
  escapeHtml,
} from "./templates";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("Mail templates & Nodemailer config", () => {
  it("escapes HTML special characters in user-supplied names", () => {
    const raw = `<script>alert("xss")</script> & 'Bob'`;
    expect(escapeHtml(raw)).toBe(
      "&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt; &amp; &#39;Bob&#39;",
    );

    const welcome = buildWelcomeEmail(`<img src=x onerror=alert(1)>`);
    expect(welcome.html).not.toContain("<img src=x");
    expect(welcome.html).toContain("&lt;img src=x onerror=alert(1)&gt;");
    expect(welcome.subject).toContain("Welcome to SQLSense");
  });

  it("renders OTP emails for every purpose safely", () => {
    for (const purpose of OTP_PURPOSES) {
      const mail = buildOtpEmail("Alice <Admin>", "482910", purpose);
      expect(mail.subject).toContain("482910");
      expect(mail.text).toContain("482910");
      expect(mail.html).toContain("482910");
      expect(mail.html).toContain("Alice &lt;Admin&gt;");
    }

    const deleted = buildAccountDeletedEmail(`"Malicious"`);
    expect(deleted.subject).toContain("deleted");
    expect(deleted.html).toContain("&quot;Malicious&quot;");
  });

  it("detects unconfigured/placeholder vs live SMTP env vars", () => {
    vi.stubEnv("SMTP_USER", "your-gmail-address@gmail.com");
    vi.stubEnv("SMTP_PASS", "your-16-char-gmail-app-password");
    expect(isMailerConfigured()).toBe(false);

    vi.stubEnv("SMTP_USER", "sqlsense.bot@gmail.com");
    vi.stubEnv("SMTP_PASS", "abcd efgh ijkl mnop");
    expect(isMailerConfigured()).toBe(true);
  });
});

describe("OTP generation, hashing & validation schemas", () => {
  it("generates 6-digit codes and hashes consistently by normalized email and purpose", () => {
    vi.stubEnv(
      "AUTH_SECRET",
      "vitest-secret-value-over-32-characters-long",
    );

    const code = generateSixDigitOtp();
    expect(code).toMatch(/^\d{6}$/);

    const hashA = hashOtpCode("  User@Example.COM ", "sign_in", "123456");
    const hashB = hashOtpCode("user@example.com", "sign_in", "123456");
    const hashDifferentPurpose = hashOtpCode(
      "user@example.com",
      "delete_account",
      "123456",
    );
    const hashDifferentCode = hashOtpCode(
      "user@example.com",
      "sign_in",
      "654321",
    );

    expect(hashA).toBe(hashB);
    expect(hashA).not.toBe(hashDifferentPurpose);
    expect(hashA).not.toBe(hashDifferentCode);
  });

  it("validates phone numbers, OTP payloads, and DELETE confirmation text", () => {
    expect(phoneNumberSchema.safeParse("").success).toBe(true);
    expect(phoneNumberSchema.safeParse("+91 98765 43210").success).toBe(true);
    expect(phoneNumberSchema.safeParse("abc").success).toBe(false);

    expect(
      otpRequestSchema.safeParse({
        email: "user@example.com",
        purpose: "sign_in",
      }).success,
    ).toBe(true);
    expect(
      otpSignInVerifySchema.safeParse({
        email: "user@example.com",
        code: "123456",
      }).success,
    ).toBe(true);
    expect(
      otpSignInVerifySchema.safeParse({
        email: "user@example.com",
        code: "12ab56",
      }).success,
    ).toBe(false);

    expect(
      accountDeleteSchema.safeParse({ confirmationText: "DELETE" }).success,
    ).toBe(true);
    expect(
      accountDeleteSchema.safeParse({ confirmationText: "delete" }).success,
    ).toBe(false);
  });
});
