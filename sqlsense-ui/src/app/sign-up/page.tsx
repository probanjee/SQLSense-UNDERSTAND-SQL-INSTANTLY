"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, Circle } from "lucide-react";
import { toast } from "sonner";
import Layout from "@/components/Layout";
import { PasswordInput } from "@/components/PasswordInput";
import { useAuth } from "@/features/auth/AuthContext";
import { OAuthButtons } from "@/features/auth/OAuthButtons";
import {
  checkPasswordRequirements,
  getFirstValidationMessage,
  getSafeAuthErrorMessage,
  signUpSchema,
} from "@/features/auth/validation";

export default function SignUp() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState("");
  const [terms, setTerms] = useState(false);
  const [loading, setLoading] = useState(false);
  const { user, loading: authLoading, refreshSession } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (user && !authLoading) {
      router.push("/dashboard");
    }
  }, [user, authLoading, router]);

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();

    const validated = signUpSchema.safeParse({
      fullName,
      email,
      password,
      confirmPassword,
      terms,
    });
    if (!validated.success) {
      toast.error(getFirstValidationMessage(validated.error));
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/auth/sign-up", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: validated.data.fullName,
          email: validated.data.email,
          password: validated.data.password,
        }),
      });

      const body = (await response.json().catch(() => ({}))) as {
        error?: string;
      };

      if (!response.ok) {
        toast.error(
          body.error || "Unable to create the account. Please try again.",
        );
        return;
      }

      await refreshSession();
      toast.success("Account created.");
      router.push("/dashboard");
    } catch (error: unknown) {
      toast.error(
        getSafeAuthErrorMessage(
          error,
          "Unable to create the account. Please try again.",
        ),
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout currentPage="/sign-up">
      <div className="min-h-[calc(100vh-200px)] flex items-center py-12">
        <div className="container">
          <div className="max-w-md mx-auto surface-card p-6 md:p-8">
            <h1 className="text-[28px] font-medium tracking-[-0.02em] text-[#1f1b16]">
              Create account
            </h1>
            <p className="mt-1 text-[14px] text-[#5e554a] mb-6">
              Save query explanations and track your SQL practice
            </p>

            <form className="space-y-4" onSubmit={handleSignUp}>
              <div>
                <label
                  htmlFor="sign-up-full-name"
                  className="block text-[13px] font-medium text-[#1f1b16] mb-1.5"
                >
                  Full name
                </label>
                <input
                  suppressHydrationWarning
                  id="sign-up-full-name"
                  name="fullName"
                  type="text"
                  autoComplete="name"
                  maxLength={100}
                  placeholder="Abc Xyz"
                  value={fullName}
                  onChange={e => setFullName(e.target.value)}
                  className="h-10 w-full rounded-lg border border-[rgba(31,27,22,0.16)] bg-[#fdfbf7] px-3.5 text-[14px] text-[#1f1b16] placeholder:text-[#7b7266] focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]/25 focus:border-[#1d4ed8]"
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="sign-up-email"
                  className="block text-[13px] font-medium text-[#1f1b16] mb-1.5"
                >
                  Email
                </label>
                <input
                  suppressHydrationWarning
                  id="sign-up-email"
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

              <div
                onFocus={() => setPasswordFocused(true)}
                onBlur={e => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                    setPasswordFocused(false);
                  }
                }}
              >
                <label
                  htmlFor="sign-up-password"
                  className="block text-[13px] font-medium text-[#1f1b16] mb-1.5"
                >
                  Password
                </label>
                <PasswordInput
                  suppressHydrationWarning
                  id="sign-up-password"
                  name="password"
                  autoComplete="new-password"
                  maxLength={72}
                  placeholder="Min 8 chars (A-z, 0-9, @#$*)"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="h-10 w-full rounded-lg border border-[rgba(31,27,22,0.16)] bg-[#fdfbf7] pl-3.5 text-[14px] text-[#1f1b16] placeholder:text-[#7b7266] focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]/25 focus:border-[#1d4ed8]"
                  required
                />
                {(passwordFocused || password.length > 0) && (
                  <ul className="mt-2 p-2.5 rounded-lg bg-[#f7f4ee] border border-[rgba(31,27,22,0.08)] grid grid-cols-1 sm:grid-cols-2 gap-x-3 gap-y-1.5 text-[11px]">
                    {checkPasswordRequirements(password).map(rule => (
                      <li
                        key={rule.key}
                        className={`inline-flex items-center gap-1.5 whitespace-nowrap ${
                          rule.met
                            ? "text-[#15803d] font-medium"
                            : "text-[#7b7266]"
                        }`}
                      >
                        {rule.met ? (
                          <CheckCircle2
                            className="w-3.5 h-3.5 shrink-0"
                            strokeWidth={1.75}
                          />
                        ) : (
                          <Circle
                            className="w-3.5 h-3.5 shrink-0"
                            strokeWidth={1.5}
                          />
                        )}
                        <span>{rule.label}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div>
                <label
                  htmlFor="sign-up-confirm-password"
                  className="block text-[13px] font-medium text-[#1f1b16] mb-1.5"
                >
                  Confirm password
                </label>
                <PasswordInput
                  suppressHydrationWarning
                  id="sign-up-confirm-password"
                  name="confirmPassword"
                  autoComplete="new-password"
                  maxLength={72}
                  placeholder="Re-enter password"
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  buttonAriaLabel={{
                    show: "Show confirm password",
                    hide: "Hide confirm password",
                  }}
                  className="h-10 w-full rounded-lg border border-[rgba(31,27,22,0.16)] bg-[#fdfbf7] pl-3.5 text-[14px] text-[#1f1b16] placeholder:text-[#7b7266] focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]/25 focus:border-[#1d4ed8]"
                  required
                />
              </div>

              <div className="flex items-start gap-2.5 pt-1">
                <input
                  suppressHydrationWarning
                  type="checkbox"
                  id="terms"
                  name="terms"
                  checked={terms}
                  onChange={e => setTerms(e.target.checked)}
                  className="w-4 h-4 rounded border-[rgba(31,27,22,0.3)] accent-[#1d4ed8] cursor-pointer mt-0.5"
                  required
                />
                <label
                  htmlFor="terms"
                  className="text-[13px] text-[#5e554a] cursor-pointer select-none"
                >
                  I agree to the{" "}
                  <Link
                    href="/terms"
                    className="font-medium text-[#1d4ed8] hover:underline"
                  >
                    Terms of Service
                  </Link>{" "}
                  and{" "}
                  <Link
                    href="/privacy"
                    className="font-medium text-[#1d4ed8] hover:underline"
                  >
                    Privacy Policy
                  </Link>
                </label>
              </div>

              <button
                suppressHydrationWarning
                type="submit"
                disabled={loading}
                className="btn-primary h-10 px-4 w-full text-[14px] disabled:opacity-50"
              >
                {loading ? "Creating account..." : "Create account"}
              </button>
            </form>

            <div className="my-6 flex items-center gap-3">
              <div className="flex-1 border-t border-[rgba(31,27,22,0.1)]" />
              <span className="text-[12px] text-[#7b7266]">or</span>
              <div className="flex-1 border-t border-[rgba(31,27,22,0.1)]" />
            </div>

            <OAuthButtons mode="sign-up" disabled={loading} />

            <p className="text-center text-[13px] text-[#5e554a] mt-6">
              Already have an account?{" "}
              <Link
                href="/sign-in"
                className="font-medium text-[#1d4ed8] hover:underline"
              >
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </Layout>
  );
}
