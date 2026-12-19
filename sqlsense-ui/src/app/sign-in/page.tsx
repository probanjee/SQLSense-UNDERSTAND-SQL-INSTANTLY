"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import Layout from "@/components/Layout";
import { useAuth } from "@/features/auth/AuthContext";
import { OAuthButtons } from "@/features/auth/OAuthButtons";
import { getOAuthErrorMessage } from "@/features/auth/oauthClient";
import {
  getFirstValidationMessage,
  getSafeAuthErrorMessage,
  signInSchema,
} from "@/features/auth/validation";

export default function SignIn() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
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

  return (
    <Layout currentPage="/sign-in">
      <div className="min-h-[calc(100vh-200px)] flex items-center py-12">
        <div className="container">
          <div className="max-w-md mx-auto surface-card p-6 md:p-8">
            <h1 className="text-[28px] font-medium tracking-[-0.02em] text-[#1f1b16]">
              Sign in
            </h1>
            <p className="mt-1 text-[14px] text-[#5e554a] mb-6">
              Access your saved SQL queries and dashboard
            </p>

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
                <input
                  suppressHydrationWarning
                  id="sign-in-password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  maxLength={72}
                  placeholder="Enter password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="h-10 w-full rounded-lg border border-[rgba(31,27,22,0.16)] bg-[#fdfbf7] px-3.5 text-[14px] text-[#1f1b16] placeholder:text-[#7b7266] focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]/25 focus:border-[#1d4ed8]"
                  required
                />
                <details className="mt-2">
                  <summary className="list-none cursor-pointer text-[12px] font-medium text-[#1d4ed8] hover:underline w-fit">
                    Forgot password?
                  </summary>
                  <p className="mt-2 p-3 rounded-lg border border-[rgba(31,27,22,0.12)] bg-[#f7f4ee] text-[12px] leading-[1.55] text-[#5e554a]">
                    Automated password reset emails are not enabled on this
                    deployment. If you joined with GitHub or Google, sign in
                    with that provider below. Otherwise email{" "}
                    <a
                      href="mailto:prosunbanerjee8@gmail.com"
                      className="font-medium text-[#1d4ed8] hover:underline"
                    >
                      prosunbanerjee8@gmail.com
                    </a>{" "}
                    for recovery assistance.
                  </p>
                </details>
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
