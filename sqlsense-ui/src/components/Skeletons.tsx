"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Loading3DStage } from "@/components/Loader3D";

interface SkeletonProps {
  className?: string;
}

export function SkeletonBlock({ className = "" }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={`skeleton-shimmer rounded-md ${className}`.trim()}
    />
  );
}

/**
 * Centers the 3D Loading Stage over the full warm-paper skeleton body
 * so slow loads hold the user cleanly from the center of the viewport.
 */
function CenteredLoaderOverSkeleton({
  ariaLabel,
  defaultTitle,
  defaultSubtitle,
  children,
}: {
  ariaLabel: string;
  defaultTitle: string;
  defaultSubtitle: string;
  children: ReactNode;
}) {
  const [slowHold, setSlowHold] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSlowHold(true);
    }, 1600);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div
      role="status"
      aria-label={ariaLabel}
      className="relative min-h-[calc(100vh-180px)] overflow-hidden"
    >
      <span className="sr-only">{ariaLabel}</span>

      {/* Underlying Skeleton Layout Holding Structure */}
      <div
        aria-hidden="true"
        className="opacity-50 pointer-events-none select-none"
      >
        {children}
      </div>

      {/* Centered 3D Loading Stage Overlay */}
      <div className="absolute inset-0 z-10 flex items-center justify-center px-4 bg-[#f7f4ee]/35 backdrop-blur-[1.5px]">
        <div className="w-full max-w-md shadow-lg rounded-2xl">
          <Loading3DStage
            compact
            title={
              slowHold
                ? "Network is slow — holding workspace..."
                : defaultTitle
            }
            subtitle={
              slowHold
                ? "Your layout skeleton is locked in place while cloud data finishes loading."
                : defaultSubtitle
            }
          />
        </div>
      </div>
    </div>
  );
}

export function WorkbenchSkeleton() {
  return (
    <CenteredLoaderOverSkeleton
      ariaLabel="Loading SQL workbench"
      defaultTitle="Loading SQL Workbench..."
      defaultSubtitle="Preparing the browser AST parser and visual explainer."
    >
      <div className="py-10 md:py-14">
        <div className="container">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            <div className="lg:col-span-5 space-y-4">
              <SkeletonBlock className="h-5 w-44 rounded-full" />
              <SkeletonBlock className="h-10 w-5/6" />
              <SkeletonBlock className="h-10 w-3/4" />
              <SkeletonBlock className="h-4 w-full" />
              <SkeletonBlock className="h-4 w-4/5" />

              <div className="flex flex-wrap gap-3 pt-3">
                <SkeletonBlock className="h-10 w-36 rounded-lg" />
                <SkeletonBlock className="h-10 w-32 rounded-lg" />
                <SkeletonBlock className="h-10 w-32 rounded-lg" />
              </div>

              <div className="surface-card p-5 mt-4 space-y-3">
                <div className="flex items-center justify-between">
                  <SkeletonBlock className="h-5 w-36" />
                  <SkeletonBlock className="h-5 w-20 rounded-full" />
                </div>
                <SkeletonBlock className="h-4 w-full" />
                <SkeletonBlock className="h-4 w-5/6" />
                <SkeletonBlock className="h-4 w-2/3" />
              </div>
            </div>

            <div className="lg:col-span-7 space-y-4">
              <div className="rounded-xl overflow-hidden border border-[#333333] bg-[#1e1e1e] p-4 space-y-3">
                <div className="flex items-center justify-between border-b border-[#333333] pb-3">
                  <SkeletonBlock className="h-4 w-40 !bg-[#2b2b2b]" />
                  <SkeletonBlock className="h-4 w-20 !bg-[#2b2b2b]" />
                </div>
                <div className="space-y-2.5 py-2">
                  <div className="skeleton-shimmer-dark h-4 w-3/5 rounded" />
                  <div className="skeleton-shimmer-dark h-4 w-4/5 rounded" />
                  <div className="skeleton-shimmer-dark h-4 w-2/3 rounded" />
                  <div className="skeleton-shimmer-dark h-4 w-3/4 rounded" />
                  <div className="skeleton-shimmer-dark h-4 w-1/2 rounded" />
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-[#333333]">
                  <div className="skeleton-shimmer-dark h-3.5 w-28 rounded" />
                  <div className="skeleton-shimmer-dark h-3.5 w-24 rounded" />
                </div>
              </div>

              <div className="surface-card p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <SkeletonBlock className="h-5 w-44" />
                  <SkeletonBlock className="h-7 w-24 rounded-md" />
                </div>
                <SkeletonBlock className="h-36 w-full rounded-lg" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </CenteredLoaderOverSkeleton>
  );
}

export function DashboardSkeleton() {
  return (
    <CenteredLoaderOverSkeleton
      ariaLabel="Loading dashboard"
      defaultTitle="Loading Dashboard..."
      defaultSubtitle="Fetching your saved SQL metrics and complexity totals."
    >
      <div className="py-10 md:py-14">
        <div className="container">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 pb-6 border-b border-[rgba(31,27,22,0.1)]">
            <div className="space-y-2">
              <SkeletonBlock className="h-8 w-44" />
              <SkeletonBlock className="h-4 w-64" />
            </div>
            <SkeletonBlock className="h-10 w-32 rounded-lg" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-10">
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="surface-card p-5 space-y-3">
                <SkeletonBlock className="h-3.5 w-24" />
                <SkeletonBlock className="h-8 w-16" />
                <SkeletonBlock className="h-3 w-32" />
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8 space-y-4">
              {Array.from({ length: 3 }, (_, i) => (
                <div key={i} className="surface-card p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <SkeletonBlock className="h-5 w-24 rounded-md" />
                    <SkeletonBlock className="h-4 w-16" />
                  </div>
                  <div className="rounded-lg bg-[#1e1e1e] p-3.5 space-y-2">
                    <div className="skeleton-shimmer-dark h-3.5 w-3/4 rounded" />
                    <div className="skeleton-shimmer-dark h-3.5 w-1/2 rounded" />
                  </div>
                </div>
              ))}
            </div>

            <div className="lg:col-span-4 space-y-4">
              <div className="surface-card p-5 space-y-5">
                {Array.from({ length: 3 }, (_, i) => (
                  <div key={i} className="space-y-2">
                    <SkeletonBlock className="h-4 w-24" />
                    <SkeletonBlock className="h-2 w-full rounded-full" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </CenteredLoaderOverSkeleton>
  );
}

export function HistorySkeleton() {
  return (
    <CenteredLoaderOverSkeleton
      ariaLabel="Loading saved query history"
      defaultTitle="Loading Query History..."
      defaultSubtitle="Synchronizing saved SELECT analyses from MongoDB."
    >
      <div className="py-10 md:py-14">
        <div className="container">
          <div className="mb-8 pb-6 border-b border-[rgba(31,27,22,0.1)] space-y-2">
            <SkeletonBlock className="h-8 w-44" />
            <SkeletonBlock className="h-4 w-72" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <SkeletonBlock className="md:col-span-2 h-11 w-full rounded-xl" />
            <SkeletonBlock className="h-11 w-full rounded-xl" />
          </div>

          <div className="space-y-4">
            {Array.from({ length: 3 }, (_, i) => (
              <div key={i} className="surface-card p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <SkeletonBlock className="h-5 w-24" />
                  <SkeletonBlock className="h-4 w-28" />
                </div>
                <div className="rounded-lg bg-[#1e1e1e] p-3.5 space-y-2">
                  <div className="skeleton-shimmer-dark h-3.5 w-4/5 rounded" />
                  <div className="skeleton-shimmer-dark h-3.5 w-2/3 rounded" />
                </div>
                <SkeletonBlock className="h-4 w-full" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </CenteredLoaderOverSkeleton>
  );
}

export function AccountSkeleton() {
  return (
    <CenteredLoaderOverSkeleton
      ariaLabel="Loading account settings"
      defaultTitle="Loading Account Settings..."
      defaultSubtitle="Retrieving profile details and security configuration."
    >
      <div className="py-10 md:py-14">
        <div className="container max-w-3xl space-y-6">
          <div className="pb-6 border-b border-[rgba(31,27,22,0.1)] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2">
              <SkeletonBlock className="h-8 w-52" />
              <SkeletonBlock className="h-4 w-80" />
            </div>
            <div className="flex gap-2">
              <SkeletonBlock className="h-9 w-24 rounded-lg" />
              <SkeletonBlock className="h-9 w-28 rounded-lg" />
            </div>
          </div>

          <div className="surface-card p-6 space-y-4">
            <SkeletonBlock className="h-5 w-40" />
            <SkeletonBlock className="h-10 w-full rounded-lg" />
            <SkeletonBlock className="h-10 w-full rounded-lg" />
            <SkeletonBlock className="h-10 w-full rounded-lg" />
            <SkeletonBlock className="h-10 w-36 rounded-lg" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="surface-card p-5 space-y-2">
              <SkeletonBlock className="h-4 w-28" />
              <SkeletonBlock className="h-8 w-16" />
            </div>
            <div className="surface-card p-5 space-y-2">
              <SkeletonBlock className="h-4 w-32" />
              <SkeletonBlock className="h-8 w-20" />
            </div>
          </div>
        </div>
      </div>
    </CenteredLoaderOverSkeleton>
  );
}

export function PracticeHubSkeleton() {
  return (
    <CenteredLoaderOverSkeleton
      ariaLabel="Loading SQL practice questions"
      defaultTitle="Loading Practice Arena..."
      defaultSubtitle="Preparing 300 Easy, Intermediate, and Hard SQL challenges."
    >
      <div className="py-10 md:py-14">
        <div className="container space-y-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-[rgba(31,27,22,0.1)]">
            <div className="space-y-2 max-w-xl">
              <SkeletonBlock className="h-4 w-44" />
              <SkeletonBlock className="h-9 w-64" />
              <SkeletonBlock className="h-4 w-full" />
            </div>
            <div className="surface-card p-4 sm:min-w-[300px] space-y-2.5">
              <SkeletonBlock className="h-4 w-full" />
              <SkeletonBlock className="h-2 w-full rounded-full" />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {Array.from({ length: 3 }, (_, i) => (
              <div key={i} className="surface-card p-5 space-y-3">
                <SkeletonBlock className="h-5 w-24 rounded-full" />
                <SkeletonBlock className="h-4 w-full" />
                <SkeletonBlock className="h-1.5 w-full rounded-full" />
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="surface-card p-5 space-y-3">
                <SkeletonBlock className="h-5 w-16" />
                <SkeletonBlock className="h-5 w-2/3" />
                <SkeletonBlock className="h-4 w-full" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </CenteredLoaderOverSkeleton>
  );
}

export function PracticeQuestionSkeleton() {
  return (
    <CenteredLoaderOverSkeleton
      ariaLabel="Loading SQL challenge"
      defaultTitle="Loading SQL Challenge..."
      defaultSubtitle="Setting up table schemas and the AST grading editor."
    >
      <div className="py-8 md:py-12">
        <div className="container space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-[rgba(31,27,22,0.1)]">
            <SkeletonBlock className="h-8 w-40 rounded-lg" />
            <div className="flex gap-2">
              <SkeletonBlock className="h-8 w-20 rounded-lg" />
              <SkeletonBlock className="h-8 w-20 rounded-lg" />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5 space-y-5">
              <div className="surface-card p-6 space-y-3">
                <SkeletonBlock className="h-6 w-3/4" />
                <SkeletonBlock className="h-4 w-full" />
                <SkeletonBlock className="h-4 w-5/6" />
              </div>
              <div className="surface-card p-5 space-y-3">
                <SkeletonBlock className="h-24 w-full rounded-lg" />
              </div>
            </div>

            <div className="lg:col-span-7 space-y-5">
              <div className="surface-card p-5 space-y-4">
                <div className="rounded-lg bg-[#1e1e1e] p-4 space-y-2.5">
                  <div className="skeleton-shimmer-dark h-4 w-1/2 rounded" />
                  <div className="skeleton-shimmer-dark h-4 w-2/3 rounded" />
                </div>
                <SkeletonBlock className="h-9 w-36 rounded-lg" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </CenteredLoaderOverSkeleton>
  );
}

export function AuthCardSkeleton() {
  return (
    <CenteredLoaderOverSkeleton
      ariaLabel="Loading authentication form"
      defaultTitle="Preparing Sign-In..."
      defaultSubtitle="Verifying session security and authentication options."
    >
      <div className="py-12">
        <div className="container">
          <div className="max-w-md mx-auto surface-card p-6 md:p-8 space-y-4">
            <SkeletonBlock className="h-8 w-44" />
            <SkeletonBlock className="h-4 w-64" />
            <SkeletonBlock className="h-10 w-full rounded-lg" />
            <SkeletonBlock className="h-10 w-full rounded-lg" />
            <SkeletonBlock className="h-10 w-full rounded-lg" />
          </div>
        </div>
      </div>
    </CenteredLoaderOverSkeleton>
  );
}
