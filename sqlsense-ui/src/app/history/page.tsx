"use client";

import { Suspense, useCallback, useState, useEffect } from "react";
import { Copy, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import Layout from "@/components/Layout";
import { HistorySkeleton } from "@/components/Skeletons";
import { SqlCodeBlock } from "@/components/SqlCodeBlock";
import { StatusPageKind, StatusPageView } from "@/components/StatusPageView";
import { useAuth } from "@/features/auth/AuthContext";
import {
  deleteSavedQuery,
  fetchSavedQueries,
  QueryApiError,
  SavedQuery,
} from "@/features/history/historyService";
import { useSearchParams } from "next/navigation";

const COMPLEXITY_BADGES: Record<string, string> = {
  SIMPLE: "bg-[#f0fdf4] text-[#15803d] border-[#15803d]/20",
  INTERMEDIATE: "bg-[#fffbeb] text-[#b45309] border-[#b45309]/20",
  ADVANCED: "bg-[#fef2f2] text-[#b91c1c] border-[#b91c1c]/20",
};

function HistoryContent() {
  const { user, loading: authLoading } = useAuth();
  const searchParams = useSearchParams();
  const [queries, setQueries] = useState<SavedQuery[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchErrorStatus, setFetchErrorStatus] =
    useState<StatusPageKind | null>(null);
  const [reloadTick, setReloadTick] = useState(0);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterComplexity, setFilterComplexity] = useState(
    () => searchParams.get("complexity") || "all",
  );

  useEffect(() => {
    if (!user) return;
    let active = true;

    fetchSavedQueries()
      .then(data => {
        if (!active) return;
        setFetchErrorStatus(null);
        setQueries(data);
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
          err instanceof Error ? err.message : "Failed to load saved queries.";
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

  const handleDelete = async (id: string) => {
    try {
      await deleteSavedQuery(id);
      setQueries(prev => prev.filter(q => q.id !== id));
      toast.success("Query deleted.");
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to delete query.";
      toast.error(message);
    }
  };

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Copied to clipboard.");
    } catch {
      toast.error("Unable to copy query.");
    }
  };

  const formatDateTime = (isoString: string) => {
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return "N/A";
    const yyyy = date.getFullYear();
    const mm = String(date.getMonth() + 1).padStart(2, "0");
    const dd = String(date.getDate()).padStart(2, "0");
    const hh = String(date.getHours()).padStart(2, "0");
    const min = String(date.getMinutes()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd} ${hh}:${min}`;
  };

  const filteredItems = queries.filter(item => {
    const matchesSearch = (item.query_text || "")
      .toLowerCase()
      .includes(searchTerm.toLowerCase());
    const matchesComplexity =
      filterComplexity === "all" ||
      (item.complexity || "").toUpperCase() === filterComplexity.toUpperCase();
    return matchesSearch && matchesComplexity;
  });

  if (authLoading || (user && loading)) {
    return (
      <Layout currentPage="/history">
        <HistorySkeleton />
      </Layout>
    );
  }

  if (!user) {
    return (
      <Layout currentPage="/history">
        <StatusPageView status="auth-required" />
      </Layout>
    );
  }

  if (fetchErrorStatus) {
    return (
      <Layout currentPage="/history">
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
    <Layout currentPage="/history">
      <div className="py-10 md:py-14 min-h-[calc(100vh-200px)]">
        <div className="container">
          <div className="mb-8 pb-6 border-b border-[rgba(31,27,22,0.1)]">
            <h1 className="text-[32px] font-medium tracking-[-0.02em] text-[#1f1b16]">
              Query history
            </h1>
            <p className="mt-1 text-[15px] text-[#5e554a]">
              Search, copy, or remove your saved SQL explanations
            </p>
          </div>

          {/* Search & Filter */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className="md:col-span-2 surface-card h-11 px-3.5 flex items-center gap-2.5">
              <Search
                className="w-4 h-4 text-[#7b7266] shrink-0"
                strokeWidth={1.5}
              />
              <input
                type="text"
                placeholder="Search queries"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                aria-label="Search saved queries"
                className="flex-1 bg-transparent outline-none text-[14px] text-[#1f1b16] placeholder:text-[#7b7266]"
              />
            </div>

            <div className="surface-card h-11 px-3.5 flex items-center">
              <select
                value={filterComplexity}
                onChange={e => setFilterComplexity(e.target.value)}
                aria-label="Filter by complexity"
                className="w-full bg-transparent outline-none text-[14px] font-medium text-[#1f1b16] cursor-pointer"
              >
                <option value="all">All complexities</option>
                <option value="Simple">Simple</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
          </div>

          <p className="font-mono text-[12px] text-[#7b7266] tabular-nums mb-5">
            {loading
              ? "Loading..."
              : `${filteredItems.length} ${filteredItems.length === 1 ? "query" : "queries"}`}
          </p>

          <div className="space-y-4">
            {!loading && filteredItems.length > 0 ? (
              filteredItems.map(item => {
                const comp = (item.complexity || "").toUpperCase();
                return (
                  <article key={item.id} className="surface-card p-5">
                    <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                      <span
                        className={`text-[12px] font-medium px-2 py-0.5 rounded border ${
                          COMPLEXITY_BADGES[comp] ||
                          "bg-[#efe9df] text-[#1f1b16] border-[rgba(31,27,22,0.1)]"
                        }`}
                      >
                        {comp.charAt(0) + comp.slice(1).toLowerCase()}
                      </span>
                      <span className="font-mono text-[12px] text-[#7b7266] tabular-nums">
                        {formatDateTime(item.created_at)}
                      </span>
                    </div>

                    <SqlCodeBlock code={item.query_text} className="mb-3" />

                    <p className="text-[14px] leading-[1.6] text-[#1f1b16] mb-4">
                      {item.explanation}
                    </p>

                    <div className="flex items-center gap-2 pt-3 border-t border-[rgba(31,27,22,0.08)]">
                      <button
                        type="button"
                        onClick={() => handleCopy(item.query_text)}
                        className="btn-secondary h-9 px-3.5 text-[13px]"
                      >
                        <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
                        <span>Copy</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        className="h-9 px-3.5 inline-flex items-center gap-1.5 rounded-lg border border-[#dc2626]/20 bg-[#fef2f2] text-[#b91c1c] text-[13px] font-medium hover:bg-[#fee2e2] transition-colors duration-150"
                      >
                        <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                        <span>Delete</span>
                      </button>
                    </div>
                  </article>
                );
              })
            ) : queries.length === 0 ? (
              <StatusPageView status="no-queries" inline />
            ) : (
              <div className="surface-card p-10 text-center">
                <p className="text-[15px] font-medium text-[#1f1b16]">
                  No saved queries match your filter
                </p>
                <p className="mt-1 text-[14px] text-[#5e554a]">
                  Clear your search term or select &ldquo;All complexities&rdquo;.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}

export default function History() {
  return (
    <Suspense
      fallback={
        <Layout currentPage="/history">
          <HistorySkeleton />
        </Layout>
      }
    >
      <HistoryContent />
    </Suspense>
  );
}
