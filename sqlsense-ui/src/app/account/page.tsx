"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Mail,
  Phone,
  ShieldAlert,
  ShieldCheck,
  User as UserIcon,
} from "lucide-react";
import { toast } from "sonner";
import Layout from "@/components/Layout";
import { LongPressDeleteButton } from "@/components/LongPressDeleteButton";
import { PasswordInput } from "@/components/PasswordInput";
import { AccountSkeleton } from "@/components/Skeletons";
import { StatusPageKind, StatusPageView } from "@/components/StatusPageView";
import { useAuth } from "@/features/auth/AuthContext";
import {
  accountUpdateSchema,
  getFirstValidationMessage,
} from "@/features/auth/validation";

interface AccountResponse {
  profile: {
    id: string;
    email: string;
    fullName: string;
    emailVerified: boolean;
    phoneNumber: string;
    hasPassword: boolean;
    linkedProviders: Array<"github" | "google">;
    createdAt: string;
  };
  stats: {
    savedCount: number;
    solvedPracticeCount: number;
  };
  capabilities: {
    emailOtpEnabled: boolean;
    smsOtpEnabled: boolean;
  };
}

export default function AccountPage() {
  const { user, loading: authLoading, refreshSession, signOut } = useAuth();
  const router = useRouter();

  const [accountData, setAccountData] = useState<AccountResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [fetchErrorStatus, setFetchErrorStatus] =
    useState<StatusPageKind | null>(null);
  const [reloadTick, setReloadTick] = useState(0);
  const [fullName, setFullName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  const [verifyOtpSent, setVerifyOtpSent] = useState(false);
  const [verifyCode, setVerifyCode] = useState("");
  const [verifyingEmail, setVerifyingEmail] = useState(false);

  const [deleteOtpSent, setDeleteOtpSent] = useState(false);
  const [deleteOtpCode, setDeleteOtpCode] = useState("");
  const [deletePassword, setDeletePassword] = useState("");
  const [confirmationText, setConfirmationText] = useState("");
  const [sendingDeleteOtp, setSendingDeleteOtp] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);

  useEffect(() => {
    if (!user) return;
    let active = true;

    fetch("/api/account", {
      method: "GET",
      credentials: "same-origin",
      cache: "no-store",
    })
      .then(async res => {
        if (!res.ok) {
          const statusKind: StatusPageKind =
            res.status === 429
              ? "rate-limited"
              : res.status === 403
                ? "access-denied"
                : "500";
          throw { statusKind, message: "Unable to load account settings." };
        }
        return (await res.json()) as AccountResponse;
      })
      .then(data => {
        if (!active) return;
        setFetchErrorStatus(null);
        setAccountData(data);
        setFullName(data.profile.fullName);
        setPhoneNumber(data.profile.phoneNumber);
      })
      .catch((err: unknown) => {
        if (!active) return;
        if (typeof navigator !== "undefined" && navigator.onLine === false) {
          setFetchErrorStatus("offline");
        } else if (
          typeof err === "object" &&
          err !== null &&
          "statusKind" in err
        ) {
          setFetchErrorStatus(
            (err as { statusKind: StatusPageKind }).statusKind,
          );
        } else {
          setFetchErrorStatus("500");
        }
        toast.error(
          err instanceof Error
            ? err.message
            : "Unable to load account settings.",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user, reloadTick]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = accountUpdateSchema.safeParse({ fullName, phoneNumber });
    if (!parsed.success) {
      toast.error(getFirstValidationMessage(parsed.error));
      return;
    }

    setSavingProfile(true);
    try {
      const res = await fetch("/api/account", {
        method: "PATCH",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const body = (await res.json().catch(() => ({}))) as {
        error?: string;
        profile?: { fullName: string; phoneNumber: string };
      };
      if (!res.ok) {
        toast.error(body.error || "Unable to save profile.");
        return;
      }
      if (body.profile && accountData) {
        setAccountData({
          ...accountData,
          profile: {
            ...accountData.profile,
            fullName: body.profile.fullName,
            phoneNumber: body.profile.phoneNumber,
          },
        });
      }
      await refreshSession();
      toast.success("Profile updated.");
    } catch {
      toast.error("Unable to update profile.");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSendVerifyOtp = async () => {
    setVerifyingEmail(true);
    try {
      const res = await fetch("/api/auth/otp/request", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ purpose: "verify_email" }),
      });
      const body = (await res.json().catch(() => ({}))) as {
        error?: string;
        message?: string;
      };
      if (!res.ok) {
        toast.error(body.error || "Unable to send verification code.");
        return;
      }
      setVerifyOtpSent(true);
      toast.success(body.message || "Verification code sent to your email.");
    } catch {
      toast.error("Unable to send verification code.");
    } finally {
      setVerifyingEmail(false);
    }
  };

  const handleConfirmVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setVerifyingEmail(true);
    try {
      const res = await fetch("/api/auth/otp/verify", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ purpose: "verify_email", code: verifyCode }),
      });
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        toast.error(body.error || "Unable to verify email code.");
        return;
      }
      setVerifyOtpSent(false);
      setVerifyCode("");
      if (accountData) {
        setAccountData({
          ...accountData,
          profile: { ...accountData.profile, emailVerified: true },
        });
      }
      toast.success("Email verified.");
    } catch {
      toast.error("Unable to verify email code.");
    } finally {
      setVerifyingEmail(false);
    }
  };

  const handleSendDeleteOtp = async () => {
    setSendingDeleteOtp(true);
    try {
      const res = await fetch("/api/auth/otp/request", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ purpose: "delete_account" }),
      });
      const body = (await res.json().catch(() => ({}))) as {
        error?: string;
        message?: string;
      };
      if (!res.ok) {
        toast.error(body.error || "Unable to send deletion confirmation code.");
        return;
      }
      setDeleteOtpSent(true);
      toast.success(body.message || "Deletion code sent to your email.");
    } catch {
      toast.error("Unable to send deletion confirmation code.");
    } finally {
      setSendingDeleteOtp(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (confirmationText.trim() !== "DELETE") {
      toast.error("Type DELETE before holding the delete button.");
      return;
    }

    setDeletingAccount(true);
    try {
      const res = await fetch("/api/account", {
        method: "DELETE",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          confirmationText: confirmationText.trim(),
          otpCode: deleteOtpCode.trim() || undefined,
          password: deletePassword || undefined,
        }),
      });
      const body = (await res.json().catch(() => ({}))) as {
        error?: string;
        message?: string;
      };
      if (!res.ok) {
        toast.error(body.error || "Unable to delete account.");
        return;
      }
      await signOut();
      toast.success("Account deleted. A confirmation email was sent if enabled.");
      router.push("/");
    } catch {
      toast.error("Unable to delete account.");
    } finally {
      setDeletingAccount(false);
    }
  };

  if (authLoading || (user && loading)) {
    return (
      <Layout currentPage="/account">
        <AccountSkeleton />
      </Layout>
    );
  }

  if (!user) {
    return (
      <Layout currentPage="/account">
        <StatusPageView status="auth-required" />
      </Layout>
    );
  }

  if (fetchErrorStatus) {
    return (
      <Layout currentPage="/account">
        <StatusPageView
          status={fetchErrorStatus}
          onAction={() => {
            setLoading(true);
            setFetchErrorStatus(null);
            setReloadTick(t => t + 1);
          }}
          secondaryLabel="Workbench"
          secondaryHref="/"
        />
      </Layout>
    );
  }

  const emailOtpEnabled = accountData?.capabilities.emailOtpEnabled ?? false;
  const isVerified = accountData?.profile.emailVerified ?? false;
  const readyForLongPress =
    confirmationText.trim() === "DELETE" &&
    (!emailOtpEnabled || /^\d{6}$/.test(deleteOtpCode.trim())) &&
    (emailOtpEnabled || !accountData?.profile.hasPassword || deletePassword.length > 0);

  return (
    <Layout currentPage="/account">
      <div className="py-10 md:py-14 min-h-[calc(100vh-200px)]">
        <div className="container max-w-3xl space-y-6">
          <div className="pb-6 border-b border-[rgba(31,27,22,0.1)] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h1 className="text-[32px] font-medium tracking-[-0.02em] text-[#1f1b16]">
                Account settings
              </h1>
              <p className="mt-1 text-[15px] text-[#5e554a]">
                Manage your profile, email verification, and account security
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Link href="/dashboard" className="btn-secondary h-9 px-3.5 text-[13px]">
                Dashboard
              </Link>
              <Link href="/practice" className="btn-primary h-9 px-3.5 text-[13px]">
                SQL Practice
              </Link>
            </div>
          </div>

          {/* Profile & Phone Details */}
              <section className="surface-card p-6">
                <div className="flex items-center gap-2.5 pb-4 mb-5 border-b border-[rgba(31,27,22,0.08)]">
                  <UserIcon className="w-4 h-4 text-[#1d4ed8]" strokeWidth={1.5} />
                  <h2 className="text-[18px] font-medium text-[#1f1b16]">
                    Profile & contact
                  </h2>
                </div>

                <form onSubmit={handleSaveProfile} className="space-y-4">
                  <div>
                    <label
                      htmlFor="account-full-name"
                      className="block text-[13px] font-medium text-[#1f1b16] mb-1.5"
                    >
                      Full name
                    </label>
                    <input
                      id="account-full-name"
                      type="text"
                      maxLength={100}
                      placeholder="Abc Xyz"
                      value={fullName}
                      onChange={e => setFullName(e.target.value)}
                      className="h-10 w-full rounded-lg border border-[rgba(31,27,22,0.16)] bg-[#fdfbf7] px-3.5 text-[14px] text-[#1f1b16] focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]/25 focus:border-[#1d4ed8]"
                      required
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <label className="text-[13px] font-medium text-[#1f1b16]">
                        Email address
                      </label>
                      {isVerified ? (
                        <span className="inline-flex items-center gap-1 text-[12px] font-medium px-2 py-0.5 rounded bg-[#f0fdf4] text-[#15803d] border border-[#15803d]/20">
                          <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                          Verified
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[12px] font-medium px-2 py-0.5 rounded bg-[#fffbeb] text-[#b45309] border border-[#b45309]/20">
                          Unverified
                        </span>
                      )}
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <div className="flex-1 h-10 rounded-lg border border-[rgba(31,27,22,0.12)] bg-[#f7f4ee] px-3.5 flex items-center gap-2 text-[14px] text-[#5e554a] font-mono truncate">
                        <Mail className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                        <span className="truncate">{accountData?.profile.email}</span>
                      </div>
                      {!isVerified && emailOtpEnabled && (
                        <button
                          type="button"
                          onClick={handleSendVerifyOtp}
                          disabled={verifyingEmail}
                          className="btn-secondary h-10 px-3.5 text-[13px] shrink-0"
                        >
                          {verifyingEmail ? "Sending..." : "Verify email"}
                        </button>
                      )}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <label
                        htmlFor="account-phone"
                        className="text-[13px] font-medium text-[#1f1b16]"
                      >
                        Phone number (optional)
                      </label>
                      <span className="text-[11px] font-mono text-[#7b7266]">
                        OTP delivery: Email active · Phone SMS disabled
                      </span>
                    </div>
                    <div className="relative">
                      <Phone
                        className="w-4 h-4 text-[#7b7266] absolute left-3.5 top-3"
                        strokeWidth={1.5}
                      />
                      <input
                        id="account-phone"
                        type="tel"
                        maxLength={24}
                        placeholder="+14155552671"
                        value={phoneNumber}
                        onChange={e => setPhoneNumber(e.target.value)}
                        className="h-10 w-full rounded-lg border border-[rgba(31,27,22,0.16)] bg-[#fdfbf7] pl-10 pr-3.5 text-[14px] text-[#1f1b16] placeholder:text-[#7b7266] focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]/25 focus:border-[#1d4ed8]"
                      />
                    </div>
                  </div>

                  <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                    <p className="text-[12px] text-[#7b7266]">
                      Saved queries: {accountData?.stats.savedCount ?? 0} · Practice solved:{" "}
                      {accountData?.stats.solvedPracticeCount ?? 0} / 300
                    </p>
                    <button
                      type="submit"
                      disabled={savingProfile}
                      className="btn-primary h-9 px-4 text-[13px] disabled:opacity-50"
                    >
                      {savingProfile ? "Saving..." : "Save changes"}
                    </button>
                  </div>
                </form>

                {verifyOtpSent && (
                  <form
                    onSubmit={handleConfirmVerifyOtp}
                    className="mt-5 p-4 rounded-xl bg-[#f7f4ee] border border-[rgba(31,27,22,0.1)] space-y-3"
                  >
                    <p className="text-[13px] font-medium text-[#1f1b16]">
                      Enter the 6-digit email verification code
                    </p>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        placeholder="6-digit OTP"
                        value={verifyCode}
                        onChange={e => setVerifyCode(e.target.value)}
                        className="h-9 flex-1 rounded-lg border border-[rgba(31,27,22,0.16)] bg-[#fdfbf7] px-3 font-mono text-[14px] tracking-widest text-[#1f1b16]"
                        required
                      />
                      <button
                        type="submit"
                        disabled={verifyingEmail}
                        className="btn-primary h-9 px-4 text-[13px]"
                      >
                        Confirm OTP
                      </button>
                    </div>
                  </form>
                )}
              </section>

              {/* Danger Zone: Long-Press Delete Account */}
              <section className="surface-card p-6 border-[#dc2626]/25">
                <div className="flex items-center gap-2.5 pb-4 mb-4 border-b border-[rgba(31,27,22,0.08)]">
                  <ShieldAlert className="w-4 h-4 text-[#b91c1c]" strokeWidth={1.5} />
                  <h2 className="text-[18px] font-medium text-[#1f1b16]">
                    Delete account
                  </h2>
                </div>

                <p className="text-[14px] leading-[1.6] text-[#5e554a] mb-5">
                  Deleting your account permanently removes your profile, all
                  saved query history, and your SQL practice progress. A
                  confirmation email is sent when Gmail SMTP is configured.
                </p>

                <div className="space-y-4">
                  {emailOtpEnabled ? (
                    <div className="p-4 rounded-xl bg-[#f7f4ee] border border-[rgba(31,27,22,0.1)] space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-[13px] font-medium text-[#1f1b16]">
                          <ShieldCheck
                            className="w-4 h-4 text-[#1d4ed8]"
                            strokeWidth={1.5}
                          />
                          <span>Step 1: Confirm deletion OTP via email</span>
                        </div>
                        <button
                          type="button"
                          onClick={handleSendDeleteOtp}
                          disabled={sendingDeleteOtp}
                          className="btn-secondary h-8 px-3 text-[12px]"
                        >
                          {sendingDeleteOtp
                            ? "Sending code..."
                            : deleteOtpSent
                              ? "Resend deletion OTP"
                              : "Send deletion OTP"}
                        </button>
                      </div>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        placeholder="Enter 6-digit OTP from email"
                        value={deleteOtpCode}
                        onChange={e => setDeleteOtpCode(e.target.value)}
                        aria-label="Account deletion OTP code"
                        className="h-10 w-full rounded-lg border border-[rgba(31,27,22,0.16)] bg-[#fdfbf7] px-3.5 font-mono text-[14px] tracking-widest text-[#1f1b16]"
                      />
                    </div>
                  ) : (
                    accountData?.profile.hasPassword && (
                      <div>
                        <label
                          htmlFor="delete-confirm-password"
                          className="block text-[13px] font-medium text-[#1f1b16] mb-1.5"
                        >
                          Step 1: Confirm current password (Email OTP disabled)
                        </label>
                        <PasswordInput
                          id="delete-confirm-password"
                          maxLength={72}
                          placeholder="Enter your password"
                          value={deletePassword}
                          onChange={e => setDeletePassword(e.target.value)}
                          className="h-10 w-full rounded-lg border border-[rgba(31,27,22,0.16)] bg-[#fdfbf7] pl-3.5 text-[14px] text-[#1f1b16]"
                        />
                      </div>
                    )
                  )}

                  <div>
                    <label
                      htmlFor="delete-confirm-text"
                      className="block text-[13px] font-medium text-[#1f1b16] mb-1.5"
                    >
                      Type <span className="font-mono text-[#b91c1c]">DELETE</span>{" "}
                      then press and hold for 2.5 seconds
                    </label>
                    <input
                      id="delete-confirm-text"
                      type="text"
                      maxLength={12}
                      placeholder="Type DELETE"
                      value={confirmationText}
                      onChange={e => setConfirmationText(e.target.value)}
                      className="h-10 w-full rounded-lg border border-[rgba(31,27,22,0.16)] bg-[#fdfbf7] px-3.5 font-mono text-[14px] text-[#1f1b16]"
                    />
                  </div>

                  <LongPressDeleteButton
                    onConfirmDelete={handleDeleteAccount}
                    disabled={!readyForLongPress}
                    loading={deletingAccount}
                  />
                </div>
              </section>
            </div>
      </div>
    </Layout>
  );
}
