"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import Layout from "@/components/Layout";
import { Loading3DStage } from "@/components/Loader3D";
import {
  AccountSkeleton,
  DashboardSkeleton,
  HistorySkeleton,
  PracticeHubSkeleton,
  WorkbenchSkeleton,
} from "@/components/Skeletons";
import {
  STATUS_PRESETS,
  StatusPageKind,
  StatusPageView,
} from "@/components/StatusPageView";

const ROUTE_BY_KIND: Partial<Record<StatusPageKind, string>> = {
  "404": "/this-route-does-not-exist",
  "500": "/server-error",
  "access-denied": "/access-denied",
  "auth-required": "/auth-required",
  maintenance: "/maintenance",
  offline: "/offline",
  "rate-limited": "/rate-limited",
  "no-queries": "/history",
  executing: "/",
  success: "/practice/1",
  "coming-soon": "/coming-soon",
  error: "/server-error",
};

export default function StatusGalleryPage() {
  const [skeletonTab, setSkeletonTab] = useState<
    | "none"
    | "loading3d"
    | "workbench"
    | "dashboard"
    | "history"
    | "account"
    | "practice"
  >("loading3d");

  return (
    <Layout currentPage="/status">
      <div className="py-10 md:py-14">
        <div className="container space-y-10">
          <div className="pb-6 border-b border-[rgba(31,27,22,0.1)] flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h1 className="text-[32px] font-medium tracking-[-0.02em] text-[#1f1b16]">
                System states &amp; loading skeletons
              </h1>
              <p className="mt-1.5 text-[15px] text-[#5e554a] max-w-2xl">
                Custom SQLSense error, offline, authentication, progress, and
                empty states paired with shimmer skeleton bodies for slow
                networks.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Link href="/loading-3d" className="btn-primary h-9 px-4 text-[13px]">
                Open 3D Loading Page
              </Link>
              <Link href="/" className="btn-secondary h-9 px-4 text-[13px]">
                Back to workbench
              </Link>
            </div>
          </div>

          {/* Interactive Skeleton Body Previewer */}
          <section className="surface-card p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-[18px] font-medium text-[#1f1b16]">
                  Slow-network skeleton body previews
                </h2>
                <p className="text-[13px] text-[#5e554a]">
                  Displayed automatically during App Router transitions,
                  session hydration, or slow MongoDB fetches.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    ["none", "Hide preview"],
                    ["loading3d", "3D Stage"],
                    ["workbench", "Workbench"],
                    ["dashboard", "Dashboard"],
                    ["history", "History"],
                    ["account", "Account"],
                    ["practice", "Practice"],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSkeletonTab(key)}
                    className={`h-8 px-3 rounded-md text-[12px] font-medium transition-colors ${
                      skeletonTab === key
                        ? "bg-[#1d4ed8] text-white"
                        : "bg-[#efe9df] text-[#1f1b16] hover:bg-[#1d4ed8] hover:text-white"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {skeletonTab !== "none" && (
              <div className="rounded-xl border border-[rgba(31,27,22,0.12)] bg-[#f7f4ee] overflow-hidden p-4">
                {skeletonTab === "loading3d" && <Loading3DStage compact />}
                {skeletonTab === "workbench" && <WorkbenchSkeleton />}
                {skeletonTab === "dashboard" && <DashboardSkeleton />}
                {skeletonTab === "history" && <HistorySkeleton />}
                {skeletonTab === "account" && <AccountSkeleton />}
                {skeletonTab === "practice" && <PracticeHubSkeleton />}
              </div>
            )}
          </section>

          {/* All 12 Custom Status Pages Grid */}
          <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {(Object.keys(STATUS_PRESETS) as StatusPageKind[]).map(kind => {
              const targetHref = ROUTE_BY_KIND[kind] || "/";
              return (
                <div key={kind} className="space-y-2">
                  <StatusPageView status={kind} inline />
                  <div className="flex justify-end px-1">
                    <Link
                      href={targetHref}
                      className="inline-flex items-center gap-1 text-[12px] font-mono text-[#5e554a] hover:text-[#1d4ed8]"
                    >
                      <span>Open route ({targetHref})</span>
                      <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                    </Link>
                  </div>
                </div>
              );
            })}
          </section>
        </div>
      </div>
    </Layout>
  );
}
