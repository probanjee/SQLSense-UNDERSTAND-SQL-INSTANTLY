"use client";

import Link from "next/link";
import {
  ArrowLeft,
  BarChart3,
  Bell,
  Clock,
  Home,
  LogIn,
  Play,
  RotateCcw,
} from "lucide-react";

export type StatusPageKind =
  | "404"
  | "500"
  | "access-denied"
  | "auth-required"
  | "maintenance"
  | "offline"
  | "rate-limited"
  | "no-queries"
  | "executing"
  | "success"
  | "coming-soon"
  | "error";

export interface StatusPreset {
  kind: StatusPageKind;
  title: string;
  description: string;
  ctaLabel?: string;
  ctaHref?: string;
  imagePath: string;
  imageAlt: string;
  showProgressBar?: boolean;
}

export const STATUS_PRESETS: Record<StatusPageKind, StatusPreset> = {
  "404": {
    kind: "404",
    title: "Page Not Found",
    description:
      "The page you're looking for doesn't exist or has been moved.",
    ctaLabel: "Go Back Home",
    ctaHref: "/",
    imagePath: "/status/404.png",
    imageAlt: "404 SQLSense page not found illustration",
  },
  "500": {
    kind: "500",
    title: "Server Error",
    description: "Something went wrong on our end. Please try again later.",
    ctaLabel: "Try Again",
    ctaHref: "/",
    imagePath: "/status/500.png",
    imageAlt: "500 server error illustration",
  },
  "access-denied": {
    kind: "access-denied",
    title: "Access Denied",
    description: "You don't have permission to access this page.",
    ctaLabel: "Go Home",
    ctaHref: "/",
    imagePath: "/status/access-denied.png",
    imageAlt: "Access denied shield lock illustration",
  },
  "auth-required": {
    kind: "auth-required",
    title: "Authentication Required",
    description: "Please sign in to continue using SQLSense.",
    ctaLabel: "Sign In",
    ctaHref: "/sign-in",
    imagePath: "/status/auth-required.png",
    imageAlt: "Authentication required illustration",
  },
  maintenance: {
    kind: "maintenance",
    title: "Under Maintenance",
    description:
      "We're currently performing scheduled maintenance. Please check back later.",
    ctaLabel: "Try Again Later",
    ctaHref: "/",
    imagePath: "/status/maintenance.png",
    imageAlt: "Database under maintenance crane illustration",
  },
  offline: {
    kind: "offline",
    title: "No Internet Connection",
    description:
      "It looks like you're offline. Check your connection and try again.",
    ctaLabel: "Retry",
    imagePath: "/status/offline.png",
    imageAlt: "Offline disconnected Wi-Fi and SQLSense laptop illustration",
  },
  "rate-limited": {
    kind: "rate-limited",
    title: "Too Many Requests",
    description: "You've hit the request limit. Please try again later.",
    ctaLabel: "Try Again Later",
    ctaHref: "/",
    imagePath: "/status/rate-limited.png",
    imageAlt: "Rate limit gauge and hourglass illustration",
  },
  "no-queries": {
    kind: "no-queries",
    title: "No Queries Yet",
    description:
      "Start by entering your first SQL query and explore the power of SQLSense.",
    ctaLabel: "Try a Query",
    ctaHref: "/",
    imagePath: "/status/no-queries.png",
    imageAlt: "SQLSense laptop empty state illustration",
  },
  executing: {
    kind: "executing",
    title: "Executing Query...",
    description: "Please wait while we process your SQL query.",
    imagePath: "/status/executing.png",
    imageAlt: "SQLSense query execution progress illustration",
    showProgressBar: true,
  },
  success: {
    kind: "success",
    title: "Query Executed Successfully!",
    description: "Your query has been processed without any errors.",
    ctaLabel: "View Results",
    imagePath: "/status/success.png",
    imageAlt: "Database query completed with checkmark illustration",
  },
  "coming-soon": {
    kind: "coming-soon",
    title: "Coming Soon",
    description: "Exciting new features are on the way. Stay tuned!",
    ctaLabel: "Notify Me",
    imagePath: "/status/coming-soon.png",
    imageAlt: "Rocket launch coming soon illustration",
  },
  error: {
    kind: "error",
    title: "Something Went Wrong",
    description: "An unexpected error occurred. Please try again later.",
    ctaLabel: "Retry",
    ctaHref: "/",
    imagePath: "/status/error.png",
    imageAlt: "Unexpected error robot illustration",
  },
};

function getCtaIcon(kind: StatusPageKind) {
  switch (kind) {
    case "404":
      return <ArrowLeft className="w-4 h-4" strokeWidth={1.5} />;
    case "access-denied":
      return <Home className="w-4 h-4" strokeWidth={1.5} />;
    case "auth-required":
      return <LogIn className="w-4 h-4" strokeWidth={1.5} />;
    case "maintenance":
    case "rate-limited":
      return <Clock className="w-4 h-4" strokeWidth={1.5} />;
    case "no-queries":
      return <Play className="w-4 h-4" strokeWidth={1.5} />;
    case "success":
      return <BarChart3 className="w-4 h-4" strokeWidth={1.5} />;
    case "coming-soon":
      return <Bell className="w-4 h-4" strokeWidth={1.5} />;
    case "500":
    case "offline":
    case "error":
    default:
      return <RotateCcw className="w-4 h-4" strokeWidth={1.5} />;
  }
}

interface StatusPageViewProps {
  status: StatusPageKind;
  title?: string;
  description?: string;
  ctaLabel?: string;
  ctaHref?: string;
  onAction?: () => void;
  secondaryLabel?: string;
  secondaryHref?: string;
  inline?: boolean;
  progressPercent?: number;
}

export function StatusPageView({
  status,
  title,
  description,
  ctaLabel,
  ctaHref,
  onAction,
  secondaryLabel,
  secondaryHref,
  inline = false,
  progressPercent = 64,
}: StatusPageViewProps) {
  const preset = STATUS_PRESETS[status];
  const resolvedTitle = title ?? preset.title;
  const resolvedDescription = description ?? preset.description;
  const resolvedCtaLabel = ctaLabel ?? preset.ctaLabel;
  const resolvedCtaHref = ctaHref ?? preset.ctaHref;

  const ctaButtonClasses =
    "inline-flex items-center justify-center gap-2 h-10 px-5 rounded-full bg-[#f59e0b] text-[#1f1b16] font-medium text-[14px] hover:bg-[#1d4ed8] hover:text-white transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1d4ed8]/30 cursor-pointer";

  const card = (
    <div
      className={`surface-card text-center mx-auto ${
        inline ? "p-8 sm:p-10 w-full" : "p-8 sm:p-10 max-w-md w-full"
      }`}
    >
      <div className="mb-5 flex justify-center">
        {/* Native img works reliably inside global-error and offline states */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={preset.imagePath}
          alt={preset.imageAlt}
          width={358}
          height={216}
          className="w-[210px] sm:w-[250px] h-auto select-none pointer-events-none"
        />
      </div>

      <h1
        className={`font-semibold tracking-[-0.015em] text-[#1f1b16] ${
          inline ? "text-[20px] sm:text-[22px]" : "text-[24px] sm:text-[26px]"
        }`}
      >
        {resolvedTitle}
      </h1>

      <p className="mt-2 text-[14px] leading-[1.6] text-[#5e554a] max-w-sm mx-auto">
        {resolvedDescription}
      </p>

      {preset.showProgressBar && (
        <div
          className="mt-6 max-w-xs mx-auto"
          role="progressbar"
          aria-valuenow={progressPercent}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div className="relative h-2.5 w-full rounded-full bg-[#efe9df] overflow-hidden border border-[rgba(31,27,22,0.08)]">
            <div
              className="h-full rounded-full bg-[#f59e0b] transition-all duration-300"
              style={{ width: `${Math.min(100, Math.max(12, progressPercent))}%` }}
            />
            <div className="sqlsense-sweep-bar absolute inset-y-0 left-0 w-1/3 rounded-full bg-white/35" />
          </div>
        </div>
      )}

      {(resolvedCtaLabel || (secondaryLabel && secondaryHref)) && (
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {resolvedCtaLabel &&
            (onAction ? (
              <button
                type="button"
                onClick={onAction}
                className={ctaButtonClasses}
              >
                {getCtaIcon(status)}
                <span>{resolvedCtaLabel}</span>
              </button>
            ) : resolvedCtaHref ? (
              <Link href={resolvedCtaHref} className={ctaButtonClasses}>
                {getCtaIcon(status)}
                <span>{resolvedCtaLabel}</span>
              </Link>
            ) : null)}

          {secondaryLabel && secondaryHref && (
            <Link
              href={secondaryHref}
              className="btn-secondary h-10 px-4 text-[14px] rounded-full"
            >
              {secondaryLabel}
            </Link>
          )}
        </div>
      )}
    </div>
  );

  if (inline) {
    return card;
  }

  return (
    <div className="min-h-[calc(100vh-200px)] flex items-center justify-center py-12 px-4">
      {card}
    </div>
  );
}
