"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import Layout from "@/components/Layout";
import { PasswordInput } from "@/components/PasswordInput";
import { useAuth } from "@/features/auth/AuthContext";
import { OAuthButtons } from "@/features/auth/OAuthButtons";
import { getOAuthErrorMessage } from "@/features/auth/oauthClient";
import {
  checkPasswordRequirements,
  getFirstValidationMessage,
  getSafeAuthErrorMessage,
  passwordResetSchema,
  signInSchema,
} from "@/features/auth/validation";

export default function SignIn() {
  const [authMode, setAuthMode] = useState<"password" | "otp">("password");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);

  const [resetOpen, setResetOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetCode, setResetCode] = useState("");
  const [resetNewPassword, setResetNewPassword] = useState("");
  const [resetOtpSent, setResetOtpSent] = useState(false);

  const [loading, setLoading] = useState(false);
  const { user, loading: authLoading, refreshSession } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (user && !authLoading) {
      router.push("/dashboard");
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const oauthError = params.get("oauth_error");
    const message = getOAuthErrorMessage(oauthError);
    if (message) {
      toast.error(message);
      params.delete("oauth_error");
      const nextSearch = params.toString();
      const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ""}`;
      window.history.replaceState(window.history.state, "", nextUrl);
    }
  }, []);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();

    const validated = signInSchema.safeParse({ email, password });
    if (!validated.success) {
      toast.error(getFirstValidationMessage(validated.error));
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/auth/sign-in", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated.data),
      });

      const body = (await response.json().catch(() => ({}))) as {
        error?: string;
      };

      if (!response.ok) {
        toast.error(body.error || "Unable to sign in. Please try again.");
        return;
      }

      await refreshSession();
      toast.success("Signed in.");
      router.push("/dashboard");
    } catch (error: unknown) {
      toast.error(
        getSafeAuthErrorMessage(error, "Unable to sign in. Please try again."),
      );
    } finally {
      setLoading(false);
    }
  };

  const handleRequestOtpSignIn = async () => {
    if (!email.trim()) {
      toast.error("Please enter your email address first.");
      return;
    }
    setLoading(true);
    try {
      const response = await fetch("/api/auth/otp/request", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), purpose: "sign_in" }),
      });
      const body = (await response.json().catch(() => ({}))) as {
        error?: string;
        message?: string;
      };
      if (!response.ok) {
        toast.error(body.error || "Unable to send OTP code.");
        return;
      }
      setOtpSent(true);
      toast.success(body.message || "Check your email for the 6-digit code.");
    } catch {
      toast.error("Unable to send OTP code. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleOtpSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const response = await fetch("/api/auth/otp/verify", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          purpose: "sign_in",
          email: email.trim(),
          code: otpCode.trim(),
        }),
      });
      const body = (await response.json().catch(() => ({}))) as {
        error?: string;
      };
      if (!response.ok) {
        toast.error(body.error || "Invalid or expired OTP code.");
        return;
      }
      await refreshSession();
      toast.success("Signed in.");
      router.push("/dashboard");
    } catch {
      toast.error("Unable to verify OTP code.");
    } finally {
      setLoading(false);
    }
  };

  const handleRequestResetOtp = async () => {
    const target = (resetEmail || email).trim();
    if (!target) {
      toast.error("Enter the email address for your account.");
      return;
    }
    setResetEmail(target);
    setLoading(true);
    try {
      const response = await fetch("/api/auth/otp/request", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: target, purpose: "reset_password" }),
      });
      const body = (await response.json().catch(() => ({}))) as {
        error?: string;
        message?: string;
      };
      if (!response.ok) {
        toast.error(body.error || "Unable to send reset code.");
        return;
      }
      setResetOtpSent(true);
      toast.success(body.message || "Reset code sent if the account exists.");
    } catch {
      toast.error("Unable to send reset code.");
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const validated = passwordResetSchema.safeParse({
      email: resetEmail || email,
      code: resetCode,
      newPassword: resetNewPassword,
    });
    if (!validated.success) {
      toast.error(getFirstValidationMessage(validated.error));
      return;
    }
    setLoading(true);
    try {
      const response = await fetch("/api/auth/password-reset", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated.data),
      });
      const body = (await response.json().catch(() => ({}))) as {
        error?: string;
        message?: string;
      };
      if (!response.ok) {
        toast.error(body.error || "Unable to reset password.");
        return;
      }
      toast.success(body.message || "Password reset. You can now sign in.");
      setResetOpen(false);
      setResetOtpSent(false);
      setResetCode("");
      setResetNewPassword("");
    } catch {
      toast.error("Unable to reset password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout currentPage="/sign-in">
      <div className="min-h-[calc(100vh-200px)] flex items-center py-12">
        <div className="container">
          <div className="max-w-md mx-auto surface-card p-6 md:p-8">
            <h1 className="text-[28px] font-medium tracking-[-0.02em] text-[#1f1b16]">
              Sign in
            </h1>
            <p className="mt-1 text-[14px] text-[#5e554a] mb-5">
              Access your saved SQL queries, practice progress, and dashboard
            </p>

            {/* Sign-in Mode Switch */}
            <div
              role="tablist"
              aria-label="Sign-in method"
              className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-[#f7f4ee] border border-[rgba(31,27,22,0.1)] mb-5"
            >
              <button
                type="button"
                role="tab"
                aria-selected={authMode === "password"}
                onClick={() => setAuthMode("password")}
                className={`h-8 rounded-md text-[13px] font-medium transition-colors duration-150 ${
                  authMode === "password"
                    ? "bg-[#fdfbf7] text-[#1f1b16] shadow-xs border border-[rgba(31,27,22,0.1)]"
                    : "text-[#5e554a] hover:text-[#1f1b16]"
                }`}
              >
                Password
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={authMode === "otp"}
                onClick={() => setAuthMode("otp")}
                className={`h-8 rounded-md text-[13px] font-medium transition-colors duration-150 ${
                  authMode === "otp"
                    ? "bg-[#fdfbf7] text-[#1f1b16] shadow-xs border border-[rgba(31,27,22,0.1)]"
                    : "text-[#5e554a] hover:text-[#1f1b16]"
                }`}
              >
                Email OTP
              </button>
            </div>

            {authMode === "password" ? (
              <form className="space-y-4" onSubmit={handleSignIn}>
                <div>
                  <label
                    htmlFor="sign-in-email"
                    className="block text-[13px] font-medium text-[#1f1b16] mb-1.5"
                  >
                    Email
                  </label>
                  <input
                    suppressHydrationWarning
                    id="sign-in-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    maxLength={254}
                    placeholder="you@example.com"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    className="h-10 w-full rounded-lg border border-[rgba(31,27,22,0.16)] bg-[#fdfbf7] px-3.5 text-[14px] text-[#1f1b16] placeholder:text-[#7b7266] focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]/25 focus:border-[#1d4ed8]"
                    required
                  />
                </div>

                <div>
                  <label
                    htmlFor="sign-in-password"
                    className="block text-[13px] font-medium text-[#1f1b16] mb-1.5"
                  >
                    Password
                  </label>
                  <PasswordInput
                    suppressHydrationWarning
                    id="sign-in-password"
                    name="password"
                    autoComplete="current-password"
                    maxLength={72}
                    placeholder="Enter password"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    className="h-10 w-full rounded-lg border border-[rgba(31,27,22,0.16)] bg-[#fdfbf7] pl-3.5 text-[14px] text-[#1f1b16] placeholder:text-[#7b7266] focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]/25 focus:border-[#1d4ed8]"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setResetOpen(prev => !prev);
                      if (!resetEmail && email) setResetEmail(email);
                    }}
                    className="mt-2 text-[12px] font-medium text-[#1d4ed8] hover:underline"
                  >
                    {resetOpen ? "Hide password reset" : "Forgot password?"}
                  </button>
                </div>

                <button
                  suppressHydrationWarning
                  type="submit"
                  disabled={loading}
                  className="btn-primary h-10 px-4 w-full text-[14px] disabled:opacity-50"
                >
                  {loading ? "Signing in..." : "Sign in"}
                </button>
              </form>
            ) : (
              <form className="space-y-4" onSubmit={handleOtpSignIn}>
                <div>
                  <label
                    htmlFor="otp-sign-in-email"
                    className="block text-[13px] font-medium text-[#1f1b16] mb-1.5"
                  >
                    Email
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="otp-sign-in-email"
                      type="email"
                      autoComplete="email"
                      maxLength={254}
                      placeholder="you@example.com"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      className="h-10 flex-1 rounded-lg border border-[rgba(31,27,22,0.16)] bg-[#fdfbf7] px-3.5 text-[14px] text-[#1f1b16] placeholder:text-[#7b7266] focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]/25 focus:border-[#1d4ed8]"
                      required
                    />
                    <button
                      type="button"
                      onClick={handleRequestOtpSignIn}
                      disabled={loading}
                      className="btn-secondary h-10 px-3 text-[13px] shrink-0 disabled:opacity-50"
                    >
                      {otpSent ? "Resend" : "Send OTP"}
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="otp-sign-in-code"
                    className="block text-[13px] font-medium text-[#1f1b16] mb-1.5"
                  >
                    6-digit email code
                  </label>
                  <input
                    id="otp-sign-in-code"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    placeholder="123456"
                    value={otpCode}
                    onChange={e => setOtpCode(e.target.value)}
                    className="h-10 w-full rounded-lg border border-[rgba(31,27,22,0.16)] bg-[#fdfbf7] px-3.5 font-mono text-[14px] tracking-widest text-[#1f1b16] placeholder:text-[#7b7266] focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]/25 focus:border-[#1d4ed8]"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="btn-primary h-10 px-4 w-full text-[14px] disabled:opacity-50"
                >
                  {loading ? "Verifying..." : "Verify & sign in"}
                </button>
              </form>
            )}

            {resetOpen && (
              <form
                onSubmit={handleResetPassword}
                className="mt-5 p-4 rounded-xl border border-[rgba(31,27,22,0.12)] bg-[#f7f4ee] space-y-3"
              >
                <p className="text-[13px] font-medium text-[#1f1b16]">
                  Reset password with Email OTP
                </p>
                <div className="flex gap-2">
                  <input
                    type="email"
                    maxLength={254}
                    placeholder="Account email"
                    value={resetEmail}
                    onChange={e => setResetEmail(e.target.value)}
                    className="h-9 flex-1 rounded-lg border border-[rgba(31,27,22,0.16)] bg-[#fdfbf7] px-3 text-[13px] text-[#1f1b16]"
                    required
                  />
                  <button
                    type="button"
                    onClick={handleRequestResetOtp}
                    disabled={loading}
                    className="btn-secondary h-9 px-3 text-[12px] shrink-0"
                  >
                    {resetOtpSent ? "Resend" : "Send code"}
                  </button>
                </div>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="6-digit OTP code"
                  value={resetCode}
                  onChange={e => setResetCode(e.target.value)}
                  className="h-9 w-full rounded-lg border border-[rgba(31,27,22,0.16)] bg-[#fdfbf7] px-3 font-mono text-[13px] tracking-widest text-[#1f1b16]"
                  required
                />
                <div className="space-y-1.5">
                  <PasswordInput
                    autoComplete="new-password"
                    maxLength={72}
                    placeholder="Min 8 chars (A-z, 0-9, @#$*)"
                    value={resetNewPassword}
                    onChange={e => setResetNewPassword(e.target.value)}
                    buttonAriaLabel={{
                      show: "Show new password",
                      hide: "Hide new password",
                    }}
                    className="h-9 w-full rounded-lg border border-[rgba(31,27,22,0.16)] bg-[#fdfbf7] pl-3 text-[13px] text-[#1f1b16]"
                    required
                  />
                  {resetNewPassword.length > 0 && (
                    <p className="text-[11px] text-[#5e554a]">
                      {checkPasswordRequirements(resetNewPassword)
                        .filter(r => !r.met)
                        .map(r => r.label)
                        .join(" · ") || "Strong password requirements met"}
                    </p>
                  )}
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="btn-primary h-9 px-4 w-full text-[13px]"
                >
                  Update password
                </button>
              </form>
            )}

            <div className="my-6 flex items-center gap-3">
              <div className="flex-1 border-t border-[rgba(31,27,22,0.1)]" />
              <span className="text-[12px] text-[#7b7266]">or</span>
              <div className="flex-1 border-t border-[rgba(31,27,22,0.1)]" />
            </div>

            <OAuthButtons mode="sign-in" disabled={loading} />

            <p className="text-center text-[13px] text-[#5e554a] mt-6">
              Don't have an account?{" "}
              <Link
                href="/sign-up"
                className="font-medium text-[#1d4ed8] hover:underline"
              >
                Sign up
              </Link>
            </p>
          </div>
        </div>
      </div>
    </Layout>
  );
}
