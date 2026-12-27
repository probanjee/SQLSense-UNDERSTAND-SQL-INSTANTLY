import { z } from "zod";

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, "Email is required.")
  .email("Please enter a valid email address.")
  .max(254, "Email is too long.");

const fullNameSchema = z
  .string()
  .trim()
  .min(2, "Full name must be at least 2 characters.")
  .max(100, "Full name is too long.");

export const phoneNumberSchema = z
  .string()
  .trim()
  .transform(val => val.replace(/[\s().-]/g, ""))
  .refine(
    val => val === "" || /^\+?[1-9]\d{6,14}$/.test(val),
    "Please enter a valid phone number (e.g. +14155552671) or leave blank.",
  );

const otpCodeSchema = z
  .string()
  .trim()
  .regex(/^\d{6}$/, "Please enter the 6-digit verification code.");

export const PASSWORD_REQUIREMENTS = [
  {
    key: "minLength",
    label: "At least 8 characters",
    test: (value: string) => value.length >= 8,
  },
  {
    key: "uppercase",
    label: "One uppercase letter (A-Z)",
    test: (value: string) => /[A-Z]/.test(value),
  },
  {
    key: "lowercase",
    label: "One lowercase letter (a-z)",
    test: (value: string) => /[a-z]/.test(value),
  },
  {
    key: "number",
    label: "One number (0-9)",
    test: (value: string) => /[0-9]/.test(value),
  },
  {
    key: "special",
    label: "One special character (@, #, $, *, etc.)",
    test: (value: string) => /[^A-Za-z0-9\s]/.test(value),
  },
] as const;

export function checkPasswordRequirements(value: string) {
  return PASSWORD_REQUIREMENTS.map(rule => ({
    key: rule.key,
    label: rule.label,
    met: rule.test(value),
  }));
}

const newPasswordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters.")
  .max(72, "Password must be 72 characters or fewer.")
  .regex(/[A-Z]/, "Password must include at least one uppercase letter (A-Z).")
  .regex(/[a-z]/, "Password must include at least one lowercase letter (a-z).")
  .regex(/[0-9]/, "Password must include at least one number (0-9).")
  .regex(
    /[^A-Za-z0-9\s]/,
    "Password must include at least one special character (such as @, #, $, *).",
  );

export const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required.").max(72),
});

export const signUpApiSchema = z.object({
  fullName: fullNameSchema,
  email: emailSchema,
  password: newPasswordSchema,
});

export const signUpSchema = signUpApiSchema
  .extend({
    confirmPassword: z.string().min(1, "Please confirm your password.").max(72),
    terms: z.boolean().refine(value => value, {
      message: "You must agree to the Terms of Service and Privacy Policy.",
    }),
  })
  .refine(data => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const otpRequestSchema = z.object({
  email: emailSchema.optional(),
  purpose: z.enum([
    "verify_email",
    "sign_in",
    "reset_password",
    "delete_account",
  ]),
});

export const otpSignInVerifySchema = z.object({
  email: emailSchema,
  code: otpCodeSchema,
});

export const otpEmailVerifySchema = z.object({
  code: otpCodeSchema,
});

export const passwordResetSchema = z.object({
  email: emailSchema,
  code: otpCodeSchema,
  newPassword: newPasswordSchema,
});

export const accountUpdateSchema = z.object({
  fullName: fullNameSchema,
  phoneNumber: phoneNumberSchema.optional().default(""),
});

export const accountDeleteSchema = z.object({
  confirmationText: z
    .string()
    .trim()
    .refine(val => val === "DELETE", "Type DELETE to confirm account removal."),
  otpCode: otpCodeSchema.optional(),
  password: z.string().max(72).optional(),
});

export function getFirstValidationMessage(error: z.ZodError): string {
  return error.issues[0]?.message || "Please check the form and try again.";
}

function extractErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof (error as { message: unknown }).message === "string"
  ) {
    return (error as { message: string }).message;
  }
  if (typeof error === "string") return error;
  return "";
}

export function getSafeAuthErrorMessage(
  error: unknown,
  fallback: string,
): string {
  const message = extractErrorMessage(error).toLowerCase();

  if (message.includes("invalid login credentials")) {
    return "Invalid email or password.";
  }
  if (message.includes("email not confirmed")) {
    return "Please verify your email before signing in.";
  }
  if (message.includes("already registered") || message.includes("already exists")) {
    return "An account with this email already exists.";
  }
  if (message.includes("rate limit") || message.includes("too many")) {
    return "Too many attempts. Please wait and try again.";
  }
  if (message.includes("not configured")) {
    return "Authentication is not configured. Check your environment variables.";
  }
  if (message.includes("fetch") || message.includes("network")) {
    return "Connection error. Please check your internet connection.";
  }

  return fallback;
}
