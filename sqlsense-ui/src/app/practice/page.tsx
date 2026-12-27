"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Database,
  Filter,
  Search,
  Trophy,
} from "lucide-react";
import Layout from "@/components/Layout";
import { PracticeHubSkeleton, SkeletonBlock } from "@/components/Skeletons";
import { useAuth } from "@/features/auth/AuthContext";
import { loadPracticeProgress } from "@/features/practice/progressService";
import {
  ALL_PRACTICE_QUESTIONS,
  EASY_QUESTIONS,
  HARD_QUESTIONS,
  INTERMEDIATE_QUESTIONS,
  getPracticeCategories,
  getQuestionsByDifficulty,
} from "@/features/practice/questions";
import { PracticeDifficulty } from "@/features/practice/types";

const PAGE_SIZE = 20;

const DIFFICULTY_META: Record<
  PracticeDifficulty,
  {
    label: string;
    subtitle: string;
    range: string;
    badgeClass: string;
  }
> = {
  EASY: {
    label: "Easy",
    subtitle: "Filtering, sorting, NULLs, LIKE, DISTINCT & LIMIT",
    range: "#001 - #100",
    badgeClass: "bg-[#ecfdf5] text-[#15803d] border-[#bbf7d0]",
  },
  INTERMEDIATE: {
    label: "Intermediate",
    subtitle: "Aggregates, GROUP BY, HAVING, Joins & CASE WHEN",
    range: "#101 - #200",
    badgeClass: "bg-[#fffbeb] text-[#b45309] border-[#fde68a]",
  },
  HARD: {
    label: "Hard",
    subtitle: "CTEs, window functions, correlated subqueries & UNION",
    range: "#201 - #300",
    badgeClass: "bg-[#fef2f2] text-[#b91c1c] border-[#fecaca]",
  },
};

export default function PracticeHubPage() {
  const { user, loading: authLoading } = useAuth();
  const [difficulty, setDifficulty] = useState<PracticeDifficulty>("EASY");
  const [category, setCategory] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<
    "ALL" | "SOLVED" | "UNSOLVED"
  >("ALL");
  const [searchTerm, setSearchTerm] = useState("");
  const [page, setPage] = useState(1);
  const [solvedIds, setSolvedIds] = useState<number[]>([]);
  const [progressReady, setProgressReady] = useState(false);

  useEffect(() => {
    if (authLoading) return;
    let cancelled = false;

    (async () => {
      const ids = await loadPracticeProgress(Boolean(user));
      if (!cancelled) {
        setSolvedIds(ids);
        setProgressReady(true);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authLoading, user]);

  const solvedSet = useMemo(() => new Set(solvedIds), [solvedIds]);

  const countsByTier = useMemo(() => {
    const countSolved = (list: typeof EASY_QUESTIONS) =>
      list.reduce((acc, q) => (solvedSet.has(q.id) ? acc + 1 : acc), 0);

    return {
      EASY: countSolved(EASY_QUESTIONS),
      INTERMEDIATE: countSolved(INTERMEDIATE_QUESTIONS),
      HARD: countSolved(HARD_QUESTIONS),
    };
  }, [solvedSet]);

  const categories = useMemo(
    () => getPracticeCategories(difficulty),
    [difficulty],
  );

  const filteredQuestions = useMemo(() => {
    const pool = getQuestionsByDifficulty(difficulty);
    const term = searchTerm.trim().toLowerCase();

    return pool.filter((q) => {
      if (category !== "ALL" && q.category !== category) {
        return false;
      }
      if (statusFilter === "SOLVED" && !solvedSet.has(q.id)) {
        return false;
      }
      if (statusFilter === "UNSOLVED" && solvedSet.has(q.id)) {
        return false;
      }
      if (!term) return true;

      return (
        String(q.id).includes(term) ||
        q.title.toLowerCase().includes(term) ||
        q.category.toLowerCase().includes(term) ||
        q.prompt.toLowerCase().includes(term) ||
        q.tables.some((t) => t.name.toLowerCase().includes(term))
      );
    });
  }, [difficulty, category, statusFilter, searchTerm, solvedSet]);

  const totalPages = Math.max(1, Math.ceil(filteredQuestions.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filteredQuestions.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  const nextUnsolvedInTier = useMemo(() => {
    const pool = getQuestionsByDifficulty(difficulty);
    return pool.find((q) => !solvedSet.has(q.id)) ?? pool[0];
  }, [difficulty, solvedSet]);

  const handleSelectDifficulty = (nextDiff: PracticeDifficulty) => {
    setDifficulty(nextDiff);
    setCategory("ALL");
    setPage(1);
  };

  const overallPercent = Math.round(
    (solvedIds.length / ALL_PRACTICE_QUESTIONS.length) * 100,
  );

  if (authLoading) {
    return (
      <Layout currentPage="/practice">
        <PracticeHubSkeleton />
      </Layout>
    );
  }

  return (
    <Layout currentPage="/practice">
      <div className="py-10 md:py-14">
        <div className="container space-y-8">
          {/* Header & Overall Mastery Banner */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-[rgba(31,27,22,0.1)]">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 font-mono text-[12px] uppercase tracking-[0.06em] text-[#5e554a]">
                <BookOpen className="w-4 h-4" strokeWidth={1.5} />
                <span>300-Question SQL Curriculum</span>
              </div>
              <h1 className="text-[32px] md:text-[36px] font-medium tracking-[-0.02em] text-[#1f1b16]">
                SQL practice arena
              </h1>
              <p className="text-[15px] md:text-[16px] text-[#5e554a] leading-[1.6]">
                Solve 100 Easy, 100 Intermediate, and 100 Hard queries against
                20 realistic schemas with instant browser AST validation and
                visual execution walkthroughs.
              </p>
            </div>

            <div className="surface-card p-4 sm:min-w-[300px] space-y-2.5">
              <div className="flex items-center justify-between text-[13px]">
                <span className="inline-flex items-center gap-1.5 font-medium text-[#1f1b16]">
                  <Trophy
                    className="w-4 h-4 text-[#1d4ed8]"
                    strokeWidth={1.5}
                  />
                  Overall Progress
                </span>
                {progressReady ? (
                  <span className="font-mono text-[#1f1b16] tabular-nums font-medium">
                    {solvedIds.length} / 300 ({overallPercent}%)
                  </span>
                ) : (
                  <SkeletonBlock className="h-4 w-24" />
                )}
              </div>
              <div className="h-2 w-full rounded-full bg-[#e6dfd3] overflow-hidden">
                {progressReady ? (
                  <div
                    className="h-full bg-[#1d4ed8] transition-all duration-300"
                    style={{ width: `${overallPercent}%` }}
                  />
                ) : (
                  <div className="h-full w-full skeleton-shimmer" />
                )}
              </div>
              <div className="flex items-center justify-between text-[12px] text-[#7b7266]">
                <span>
                  {user
                    ? "Synced to your SQLSense account"
                    : "Saved in browser storage"}
                </span>
                {!user && (
                  <Link
                    href="/sign-in"
                    className="text-[#1d4ed8] hover:underline font-medium"
                  >
                    Sign in to sync
                  </Link>
                )}
              </div>
            </div>
          </div>

          {/* Difficulty Tier Selector Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {(["EASY", "INTERMEDIATE", "HARD"] as PracticeDifficulty[]).map(
              (tier) => {
                const meta = DIFFICULTY_META[tier];
                const solvedInTier = countsByTier[tier];
                const active = difficulty === tier;

                return (
                  <button
                    key={tier}
                    type="button"
                    onClick={() => handleSelectDifficulty(tier)}
                    className={`text-left surface-card p-5 transition-all ${
                      active
                        ? "border-[#1d4ed8] ring-2 ring-[#1d4ed8]/15 bg-[#fdfbf7]"
                        : "hover:border-[rgba(31,27,22,0.28)]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-mono uppercase tracking-[0.04em] border ${meta.badgeClass}`}
                      >
                        {meta.label}
                      </span>
                      <span className="font-mono text-[12px] text-[#7b7266] tabular-nums">
                        {meta.range}
                      </span>
                    </div>
                    <p className="text-[13px] text-[#5e554a] leading-[1.45] mb-3">
                      {meta.subtitle}
                    </p>
                    <div className="flex items-center justify-between text-[12px] font-mono text-[#1f1b16] tabular-nums">
                      <span>{solvedInTier} / 100 solved</span>
                      <span>{solvedInTier}%</span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full rounded-full bg-[#e6dfd3] overflow-hidden">
                      <div
                        className="h-full bg-[#1d4ed8] transition-all duration-300"
                        style={{ width: `${solvedInTier}%` }}
                      />
                    </div>
                  </button>
                );
              },
            )}
          </div>

          {/* Search, Category Filter & Quick Jump Bar */}
          <div className="surface-card p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
              <div className="relative flex-1 max-w-md">
                <Search
                  className="w-4 h-4 text-[#7b7266] absolute left-3 top-1/2 -translate-y-1/2"
                  strokeWidth={1.5}
                />
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search by #number, title, or table name..."
                  className="w-full h-9 pl-9 pr-3 rounded-md border border-[rgba(31,27,22,0.16)] bg-[#fdfbf7] text-[13px] text-[#1f1b16] focus:outline-none focus:border-[#1d4ed8]"
                  aria-label="Search SQL practice questions"
                />
              </div>

              <div className="flex items-center gap-2">
                <Filter
                  className="w-4 h-4 text-[#7b7266] shrink-0"
                  strokeWidth={1.5}
                />
                <select
                  value={category}
                  onChange={(e) => {
                    setCategory(e.target.value);
                    setPage(1);
                  }}
                  className="h-9 px-2.5 rounded-md border border-[rgba(31,27,22,0.16)] bg-[#fdfbf7] text-[13px] text-[#1f1b16] focus:outline-none focus:border-[#1d4ed8]"
                  aria-label="Filter by SQL topic"
                >
                  <option value="ALL">All topics</option>
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>

                <select
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(
                      e.target.value as "ALL" | "SOLVED" | "UNSOLVED",
                    );
                    setPage(1);
                  }}
                  className="h-9 px-2.5 rounded-md border border-[rgba(31,27,22,0.16)] bg-[#fdfbf7] text-[13px] text-[#1f1b16] focus:outline-none focus:border-[#1d4ed8]"
                  aria-label="Filter by completion status"
                >
                  <option value="ALL">All status</option>
                  <option value="UNSOLVED">Unsolved only</option>
                  <option value="SOLVED">Solved only</option>
                </select>
              </div>
            </div>

            {nextUnsolvedInTier && (
              <Link
                href={`/practice/${nextUnsolvedInTier.id}`}
                className="btn-primary h-9 px-4 text-[13px] gap-1.5 shrink-0"
              >
                <span>
                  {solvedSet.has(nextUnsolvedInTier.id)
                    ? "Open #100"
                    : `Solve next (#${String(nextUnsolvedInTier.id).padStart(3, "0")})`}
                </span>
                <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
              </Link>
            )}
          </div>

          {/* Question List Grid */}
          {pageItems.length === 0 ? (
            <div className="surface-card p-10 text-center space-y-3">
              <p className="text-[15px] font-medium text-[#1f1b16]">
                No practice questions match your current filters.
              </p>
              <button
                type="button"
                onClick={() => {
                  setCategory("ALL");
                  setStatusFilter("ALL");
                  setSearchTerm("");
                  setPage(1);
                }}
                className="btn-secondary h-9 px-4 text-[13px]"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {pageItems.map((q) => {
                const isSolved = solvedSet.has(q.id);
                const meta = DIFFICULTY_META[q.difficulty];

                return (
                  <article
                    key={q.id}
                    className={`surface-card p-5 flex flex-col justify-between gap-4 transition-colors ${
                      isSolved ? "border-[#86efac] bg-[#fdfbf7]" : ""
                    }`}
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-[12px] font-medium text-[#5e554a] tabular-nums">
                            #{String(q.id).padStart(3, "0")}
                          </span>
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-mono border ${meta.badgeClass}`}
                          >
                            {meta.label}
                          </span>
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] bg-[#efe9df] text-[#5e554a]">
                            {q.category}
                          </span>
                        </div>

                        {isSolved && (
                          <span className="inline-flex items-center gap-1 text-[12px] font-medium text-[#15803d]">
                            <CheckCircle2
                              className="w-4 h-4"
                              strokeWidth={1.5}
                            />
                            Solved
                          </span>
                        )}
                      </div>

                      <h2 className="text-[16px] font-medium text-[#1f1b16]">
                        {q.title}
                      </h2>

                      <p className="text-[13px] text-[#5e554a] leading-[1.55] line-clamp-2">
                        {q.prompt}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-[rgba(31,27,22,0.08)] flex items-center justify-between gap-3">
                      <div className="flex items-center gap-1.5 flex-wrap text-[11px] font-mono text-[#7b7266]">
                        <Database className="w-3.5 h-3.5" strokeWidth={1.5} />
                        {q.tables.map((t) => (
                          <span
                            key={t.name}
                            className="px-1.5 py-0.5 rounded bg-[#f3eee5] text-[#5e554a]"
                          >
                            {t.name}
                          </span>
                        ))}
                      </div>

                      <Link
                        href={`/practice/${q.id}`}
                        className="btn-secondary h-8 px-3 text-[13px] gap-1 shrink-0"
                      >
                        <span>{isSolved ? "Review" : "Solve"}</span>
                        <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Pagination Controls */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
            <p className="text-[13px] text-[#7b7266] font-mono tabular-nums">
              Showing{" "}
              {filteredQuestions.length === 0
                ? 0
                : (safePage - 1) * PAGE_SIZE + 1}
              –{Math.min(safePage * PAGE_SIZE, filteredQuestions.length)} of{" "}
              {filteredQuestions.length} {DIFFICULTY_META[difficulty].label}{" "}
              questions
            </p>

            {totalPages > 1 && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="btn-secondary h-8 px-2.5 text-[13px] disabled:opacity-40"
                  aria-label="Previous page"
                >
                  <ChevronLeft className="w-4 h-4" strokeWidth={1.5} />
                </button>

                {Array.from({ length: totalPages }, (_, idx) => idx + 1).map(
                  (num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setPage(num)}
                      className={`h-8 min-w-[32px] px-2 rounded-md text-[13px] font-mono transition-colors ${
                        num === safePage
                          ? "bg-[#1d4ed8] text-white"
                          : "bg-[#efe9df] text-[#1f1b16] hover:bg-[#1d4ed8] hover:text-white"
                      }`}
                    >
                      {num}
                    </button>
                  ),
                )}

                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="btn-secondary h-8 px-2.5 text-[13px] disabled:opacity-40"
                  aria-label="Next page"
                >
                  <ChevronRight className="w-4 h-4" strokeWidth={1.5} />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
