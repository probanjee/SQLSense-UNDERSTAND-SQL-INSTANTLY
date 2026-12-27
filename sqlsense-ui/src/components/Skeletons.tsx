"use client";

import { useEffect, useState } from "react";
import { Loader3D } from "@/components/Loader3D";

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

export function SlowNetworkBanner({ show }: { show?: boolean }) {
  const [slowHold, setSlowHold] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSlowHold(true);
    }, 1600);
    return () => window.clearTimeout(timer);
  }, []);

  const isSlow = Boolean(show || slowHold);

  return (
    <div
      className={`mb-5 inline-flex items-center gap-3 px-3.5 py-1.5 rounded-full border text-[12px] transition-colors ${
        isSlow
          ? "bg-[#fffbeb] border-[#fde68a] text-[#92400e]"
          : "bg-[#fdfbf7] border-[rgba(31,27,22,0.12)] text-[#5e554a]"
      }`}
    >
      <Loader3D size="sm" />
      <span className="font-medium">
        {isSlow
          ? "Network is taking a moment — holding your workspace ready..."
          : "Preparing SQLSense workspace..."}
      </span>
    </div>
  );
}

export function WorkbenchSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading SQL workbench"
      className="py-10 md:py-14 min-h-[calc(100vh-200px)]"
    >
      <span className="sr-only">Loading SQL workbench...</span>
      <div className="container">
        <SlowNetworkBanner />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* Left Hero & Action Skeleton */}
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

          {/* Right Dark+ SQL Editor Skeleton */}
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
                <div className="skeleton-shimmer-dark h-4 w-2/5 rounded" />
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
              <div className="flex flex-wrap gap-2">
                <SkeletonBlock className="h-8 w-24 rounded-full" />
                <SkeletonBlock className="h-8 w-28 rounded-full" />
                <SkeletonBlock className="h-8 w-28 rounded-full" />
                <SkeletonBlock className="h-8 w-24 rounded-full" />
              </div>
              <SkeletonBlock className="h-40 w-full rounded-lg" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading dashboard"
      className="py-10 md:py-14 min-h-[calc(100vh-200px)]"
    >
      <span className="sr-only">Loading dashboard metrics...</span>
      <div className="container">
        <SlowNetworkBanner />

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 pb-6 border-b border-[rgba(31,27,22,0.1)]">
          <div className="space-y-2">
            <SkeletonBlock className="h-8 w-44" />
            <SkeletonBlock className="h-4 w-64" />
          </div>
          <SkeletonBlock className="h-10 w-32 rounded-lg" />
        </div>

        {/* 4 Stat Cards */}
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
            <div className="flex items-center justify-between mb-2">
              <SkeletonBlock className="h-5 w-40" />
              <SkeletonBlock className="h-4 w-16" />
            </div>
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
            <SkeletonBlock className="h-5 w-32" />
            <div className="surface-card p-5 space-y-5">
              {Array.from({ length: 3 }, (_, i) => (
                <div key={i} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <SkeletonBlock className="h-4 w-24" />
                    <SkeletonBlock className="h-4 w-12" />
                  </div>
                  <SkeletonBlock className="h-2 w-full rounded-full" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function HistorySkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading saved query history"
      className="py-10 md:py-14 min-h-[calc(100vh-200px)]"
    >
      <span className="sr-only">Loading saved queries...</span>
      <div className="container">
        <SlowNetworkBanner />

        <div className="mb-8 pb-6 border-b border-[rgba(31,27,22,0.1)] space-y-2">
          <SkeletonBlock className="h-8 w-44" />
          <SkeletonBlock className="h-4 w-72" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <SkeletonBlock className="md:col-span-2 h-11 w-full rounded-xl" />
          <SkeletonBlock className="h-11 w-full rounded-xl" />
        </div>

        <SkeletonBlock className="h-4 w-24 mb-5" />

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
              <SkeletonBlock className="h-4 w-3/4" />
              <div className="flex gap-2 pt-2 border-t border-[rgba(31,27,22,0.08)]">
                <SkeletonBlock className="h-9 w-20 rounded-lg" />
                <SkeletonBlock className="h-9 w-20 rounded-lg" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AccountSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading account settings"
      className="py-10 md:py-14 min-h-[calc(100vh-200px)]"
    >
      <span className="sr-only">Loading account settings...</span>
      <div className="container max-w-3xl space-y-6">
        <SlowNetworkBanner />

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
  );
}

export function PracticeHubSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading SQL practice questions"
      className="py-10 md:py-14 min-h-[calc(100vh-200px)]"
    >
      <span className="sr-only">Loading SQL practice arena...</span>
      <div className="container space-y-8">
        <SlowNetworkBanner />

        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-[rgba(31,27,22,0.1)]">
          <div className="space-y-2 max-w-xl">
            <SkeletonBlock className="h-4 w-44" />
            <SkeletonBlock className="h-9 w-64" />
            <SkeletonBlock className="h-4 w-full" />
          </div>
          <div className="surface-card p-4 sm:min-w-[300px] space-y-2.5">
            <SkeletonBlock className="h-4 w-full" />
            <SkeletonBlock className="h-2 w-full rounded-full" />
            <SkeletonBlock className="h-3.5 w-44" />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="surface-card p-5 space-y-3">
              <div className="flex justify-between">
                <SkeletonBlock className="h-5 w-24 rounded-full" />
                <SkeletonBlock className="h-4 w-20" />
              </div>
              <SkeletonBlock className="h-4 w-full" />
              <SkeletonBlock className="h-1.5 w-full rounded-full" />
            </div>
          ))}
        </div>

        <SkeletonBlock className="h-16 w-full rounded-xl" />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="surface-card p-5 space-y-3">
              <div className="flex gap-2">
                <SkeletonBlock className="h-5 w-12" />
                <SkeletonBlock className="h-5 w-20 rounded-full" />
              </div>
              <SkeletonBlock className="h-5 w-2/3" />
              <SkeletonBlock className="h-4 w-full" />
              <div className="flex justify-between pt-2 border-t border-[rgba(31,27,22,0.08)]">
                <SkeletonBlock className="h-5 w-32" />
                <SkeletonBlock className="h-8 w-20 rounded-lg" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function PracticeQuestionSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading SQL challenge"
      className="py-8 md:py-12 min-h-[calc(100vh-200px)]"
    >
      <span className="sr-only">Loading SQL challenge...</span>
      <div className="container space-y-6">
        <SlowNetworkBanner />

        <div className="flex items-center justify-between pb-4 border-b border-[rgba(31,27,22,0.1)]">
          <div className="flex items-center gap-3">
            <SkeletonBlock className="h-8 w-32 rounded-lg" />
            <SkeletonBlock className="h-5 w-24" />
            <SkeletonBlock className="h-5 w-20 rounded-full" />
          </div>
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
              <SkeletonBlock className="h-4 w-36" />
              <SkeletonBlock className="h-24 w-full rounded-lg" />
              <SkeletonBlock className="h-24 w-full rounded-lg" />
            </div>
          </div>

          <div className="lg:col-span-7 space-y-5">
            <div className="surface-card p-5 space-y-4">
              <div className="rounded-lg bg-[#1e1e1e] p-4 space-y-2.5">
                <div className="skeleton-shimmer-dark h-4 w-1/2 rounded" />
                <div className="skeleton-shimmer-dark h-4 w-2/3 rounded" />
                <div className="skeleton-shimmer-dark h-4 w-1/3 rounded" />
              </div>
              <div className="flex gap-2">
                <SkeletonBlock className="h-9 w-36 rounded-lg" />
                <SkeletonBlock className="h-9 w-32 rounded-lg" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function AuthCardSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading authentication form"
      className="min-h-[calc(100vh-200px)] flex items-center py-12"
    >
      <span className="sr-only">Loading form...</span>
      <div className="container">
        <div className="max-w-md mx-auto surface-card p-6 md:p-8 space-y-4">
          <SkeletonBlock className="h-8 w-44" />
          <SkeletonBlock className="h-4 w-64 mb-2" />
          <SkeletonBlock className="h-10 w-full rounded-lg" />
          <SkeletonBlock className="h-10 w-full rounded-lg" />
          <SkeletonBlock className="h-10 w-full rounded-lg" />
          <SkeletonBlock className="h-10 w-full rounded-lg" />
        </div>
      </div>
    </div>
  );
}
