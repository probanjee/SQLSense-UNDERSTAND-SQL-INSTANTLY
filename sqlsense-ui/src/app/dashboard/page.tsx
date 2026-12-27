"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import Layout from "@/components/Layout";
import { DashboardSkeleton } from "@/components/Skeletons";
import { SqlCodeBlock } from "@/components/SqlCodeBlock";
import { StatusPageKind, StatusPageView } from "@/components/StatusPageView";
import { useAuth } from "@/features/auth/AuthContext";
import {
  fetchSavedQueries,
  QueryApiError,
  SavedQuery,
} from "@/features/history/historyService";

const COMPLEXITY_BADGES: Record<string, string> = {
  SIMPLE: "bg-[#f0fdf4] text-[#15803d] border-[#15803d]/20",
  INTERMEDIATE: "bg-[#fffbeb] text-[#b45309] border-[#b45309]/20",
  ADVANCED: "bg-[#fef2f2] text-[#b91c1c] border-[#b91c1c]/20",
};

export default function Dashboard() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [queries, setQueries] = useState<SavedQuery[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchErrorStatus, setFetchErrorStatus] =
    useState<StatusPageKind | null>(null);
  const [reloadTick, setReloadTick] = useState(0);
  const [nowMs, setNowMs] = useState<number | null>(null);

  useEffect(() => {
    if (!user) return;
    let active = true;

    fetchSavedQueries()
      .then(data => {
        if (!active) return;
        setFetchErrorStatus(null);
        setQueries(data);
        setNowMs(Date.now());
      })
      .catch((err: unknown) => {
        if (!active) return;
        if (typeof navigator !== "undefined" && navigator.onLine === false) {
          setFetchErrorStatus("offline");
        } else if (err instanceof QueryApiError && err.status === 429) {
          setFetchErrorStatus("rate-limited");
        } else if (err instanceof QueryApiError && err.status === 403) {
          setFetchErrorStatus("access-denied");
        } else {
          setFetchErrorStatus("500");
        }
        const message =
          err instanceof Error
            ? err.message
            : "Failed to load dashboard metrics.";
        toast.error(message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user, reloadTick]);

  const handleRetry = useCallback(() => {
    setLoading(true);
    setFetchErrorStatus(null);
    setReloadTick(t => t + 1);
  }, []);

  const totalQueries = queries.length;

  const getAverageComplexity = () => {
    if (queries.length === 0) return "None";
    const counts: Record<string, number> = {
      SIMPLE: 0,
      INTERMEDIATE: 0,
      ADVANCED: 0,
    };
    queries.forEach(q => {
      const comp = (q.complexity || "").toUpperCase();
      if (counts[comp] !== undefined) {
        counts[comp]++;
      }
    });

    let maxKey = "SIMPLE";
    let maxVal = counts.SIMPLE;
    if (counts.INTERMEDIATE > maxVal) {
      maxKey = "INTERMEDIATE";
      maxVal = counts.INTERMEDIATE;
    }
    if (counts.ADVANCED > maxVal) {
      maxKey = "ADVANCED";
    }
    return maxKey.charAt(0) + maxKey.slice(1).toLowerCase();
  };

  const totalTips = queries.reduce(
    (acc, q) => acc + (q.optimization_tips?.length || 0),
    0,
  );
  const timeSavedHrs = totalQueries * 0.25;
  const timeSavedStr =
    timeSavedHrs === 0 ? "0 hrs" : `${timeSavedHrs.toFixed(1)} hrs`;

  const stats = [
    {
      label: "Queries saved",
      value: String(totalQueries),
      meta: "In personal history",
    },
    {
      label: "Most common tier",
      value: getAverageComplexity(),
      meta: "Across saved queries",
    },
    {
      label: "Optimization notes",
      value: String(totalTips),
      meta: "Logged across queries",
    },
    {
      label: "Est. review time",
      value: timeSavedStr,
      meta: "At 15 min per query",
    },
  ];

  const recentAnalyses = queries.slice(0, 4);
  const simpleCount = queries.filter(
    q => (q.complexity || "").toUpperCase() === "SIMPLE",
  ).length;
  const intermediateCount = queries.filter(
    q => (q.complexity || "").toUpperCase() === "INTERMEDIATE",
  ).length;
  const advancedCount = queries.filter(
    q => (q.complexity || "").toUpperCase() === "ADVANCED",
  ).length;

  const savedCollections = [
    { title: "Simple", count: simpleCount, barColor: "bg-[#15803d]" },
    { title: "Intermediate", count: intermediateCount, barColor: "bg-[#b45309]" },
    { title: "Advanced", count: advancedCount, barColor: "bg-[#b91c1c]" },
  ];

  const getRelativeTimeString = (isoString: string) => {
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime()) || nowMs === null) {
      return Number.isNaN(date.getTime()) ? "N/A" : date.toISOString().slice(0, 10);
    }
    const diffSecs = Math.max(
      0,
      Math.floor((nowMs - date.getTime()) / 1000),
    );
    const diffMins = Math.floor(diffSecs / 60);
    const diffHrs = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHrs / 24);
    if (diffSecs < 60) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHrs < 24) return `${diffHrs}h ago`;
    return `${diffDays}d ago`;
  };

  if (authLoading || (user && loading)) {
    return (
      <Layout currentPage="/dashboard">
        <DashboardSkeleton />
      </Layout>
    );
  }

  if (!user) {
    return (
      <Layout currentPage="/dashboard">
        <StatusPageView status="auth-required" />
      </Layout>
    );
  }

  if (fetchErrorStatus) {
    return (
      <Layout currentPage="/dashboard">
        <StatusPageView
          status={fetchErrorStatus}
          onAction={handleRetry}
          secondaryLabel="Workbench"
          secondaryHref="/"
        />
      </Layout>
    );
  }

  return (
    <Layout currentPage="/dashboard">
      <div className="py-10 md:py-14 min-h-[calc(100vh-200px)]">
        <div className="container">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 pb-6 border-b border-[rgba(31,27,22,0.1)]">
            <div>
              <h1 className="text-[32px] font-medium tracking-[-0.02em] text-[#1f1b16]">
                Dashboard
              </h1>
              <p className="mt-1 text-[15px] text-[#5e554a]">
                Saved query metrics and recent analyses
              </p>
            </div>
            <Link href="/" className="btn-primary h-10 px-4 text-[14px]">
              New analysis
            </Link>
          </div>

          {/* Stat Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-10">
            {stats.map(stat => (
              <div key={stat.label} className="surface-card p-5">
                <p className="text-[13px] text-[#5e554a]">{stat.label}</p>
                <p className="mt-2 text-[28px] leading-none font-medium text-[#1f1b16] tabular-nums">
                  {stat.value}
                </p>
                <p className="mt-2 text-[12px] text-[#7b7266]">{stat.meta}</p>
              </div>
            ))}
          </div>

          {/* Main Asymmetric Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-[18px] font-medium text-[#1f1b16]">
                  Recent saved queries
                </h2>
                <Link
                  href="/history"
                  className="text-[13px] font-medium text-[#1d4ed8] hover:underline"
                >
                  View all
                </Link>
              </div>

              <div className="space-y-4">
                {!loading && recentAnalyses.length > 0 ? (
                  recentAnalyses.map(analysis => {
                    const comp = (analysis.complexity || "").toUpperCase();
                    return (
                      <div key={analysis.id} className="surface-card p-5">
                        <div className="flex items-center justify-between gap-3 mb-3">
                          <span
                            className={`text-[12px] font-medium px-2 py-0.5 rounded border ${
                              COMPLEXITY_BADGES[comp] ||
                              "bg-[#efe9df] text-[#1f1b16] border-[rgba(31,27,22,0.1)]"
                            }`}
                          >
                            {comp.charAt(0) + comp.slice(1).toLowerCase()}
                          </span>
                          <span className="font-mono text-[12px] text-[#7b7266] tabular-nums">
                            {getRelativeTimeString(analysis.created_at)}
                          </span>
                        </div>
                        <SqlCodeBlock code={analysis.query_text} />
                      </div>
                    );
                  })
                ) : (
                  <StatusPageView status="no-queries" inline />
                )}
              </div>
            </div>

            <div className="lg:col-span-4">
              <h2 className="text-[18px] font-medium text-[#1f1b16] mb-4">
                By complexity
              </h2>
              <div className="surface-card p-5 space-y-5">
                {savedCollections.map(collection => {
                  const pct =
                    totalQueries > 0
                      ? Math.round((collection.count / totalQueries) * 100)
                      : 0;
                  return (
                    <div key={collection.title}>
                      <div className="flex items-baseline justify-between text-[14px] mb-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            router.push(
                              `/history?complexity=${collection.title}`,
                            )
                          }
                          className="font-medium text-[#1f1b16] hover:text-[#1d4ed8] transition-colors duration-150"
                        >
                          {collection.title}
                        </button>
                        <span className="font-mono text-[13px] text-[#5e554a] tabular-nums">
                          {collection.count} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-[#efe9df] overflow-hidden">
                        <div
                          className={`h-full rounded-full ${collection.barColor}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
