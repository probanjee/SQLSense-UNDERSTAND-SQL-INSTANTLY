"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertTriangle, Bookmark, Play, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import Layout from "@/components/Layout";
import { WorkbenchSkeleton } from "@/components/Skeletons";
import { SqlCodeEditor } from "@/components/SqlCodeEditor";
import { SqlVisualExplainer } from "@/components/SqlVisualExplainer";
import { StatusPageView } from "@/components/StatusPageView";
import { useAuth } from "@/features/auth/AuthContext";
import { saveQuery, QueryApiError } from "@/features/history/historyService";
import { analyzeSql } from "@/features/sql/analyzeSql";
import { AnalysisResult, ComplexityLevel } from "@/features/sql/types";
import { buildVisualPipeline } from "@/features/sql/visualPipeline";

const SAMPLES = [
  `SELECT u.name,
  COUNT(o.id) AS order_count
FROM users u
LEFT JOIN orders o ON u.id = o.user_id
GROUP BY u.name;`,
  `SELECT name, price
FROM products
WHERE price > 100
ORDER BY price DESC;`,
  `SELECT category,
  AVG(price) AS avg_price
FROM products
GROUP BY category
HAVING AVG(price) > 50;`,
  `SELECT *
FROM users
WHERE age > 18
LIMIT 5;`,
  `WITH paid_orders AS (
  SELECT user_id, total
  FROM orders
  WHERE status = 'paid' AND deleted_at IS NULL
)
SELECT user_id,
  total,
  ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY total DESC) AS rn
FROM paid_orders;`,
];

const COMPLEXITY_BADGE_STYLES: Record<ComplexityLevel, string> = {
  SIMPLE: "bg-[#f0fdf4] text-[#15803d] border-[#15803d]/20",
  INTERMEDIATE: "bg-[#fffbeb] text-[#b45309] border-[#b45309]/20",
  ADVANCED: "bg-[#fef2f2] text-[#b91c1c] border-[#b91c1c]/20",
};

function formatComplexityLabel(level: ComplexityLevel): string {
  return level.charAt(0) + level.slice(1).toLowerCase();
}

function WorkbenchContent() {
  const searchParams = useSearchParams();
  const initialQueryParam = searchParams.get("query");
  const initialQuery = initialQueryParam || SAMPLES[0];

  const initialResult = useMemo(() => analyzeSql(initialQuery), [initialQuery]);

  const [sqlQuery, setSqlQuery] = useState(initialQuery);
  const [showExplanation, setShowExplanation] = useState(initialResult.success);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(
    initialResult.success ? initialResult : null,
  );
  const [error, setError] = useState<string | null>(
    initialResult.success
      ? null
      : initialResult.error || "Unable to parse this SQL query.",
  );
  const [saving, setSaving] = useState(false);
  const [sampleIdx, setSampleIdx] = useState(0);

  const { user } = useAuth();
  const router = useRouter();

  const handleExplain = (queryToUse?: string) => {
    setError(null);
    const query = queryToUse !== undefined ? queryToUse : sqlQuery;
    const result = analyzeSql(query);
    if (result.success) {
      setAnalysis(result);
      setShowExplanation(true);
    } else {
      setError(result.error || "Unable to parse this SQL query.");
      setShowExplanation(false);
    }
  };

  const handleSample = () => {
    const nextIdx = (sampleIdx + 1) % SAMPLES.length;
    setSampleIdx(nextIdx);
    const query = SAMPLES[nextIdx];
    setSqlQuery(query);
    handleExplain(query);
  };

  const handleSaveQuery = async () => {
    if (!user) {
      toast("Sign in to save queries", {
        description: "Sign in to store this explanation in your query history.",
        action: {
          label: "Sign in",
          onClick: () => router.push("/sign-in"),
        },
      });
      return;
    }

    if (!analysis?.success || !analysis.query || !analysis.explanation || !analysis.complexity) {
      toast.error("Explain a valid query before saving.");
      return;
    }

    setSaving(true);
    try {
      await saveQuery({
        query_text: analysis.query,
        explanation: analysis.explanation,
        complexity: analysis.complexity,
        optimization_tips: analysis.optimizationTips || [],
      });
      toast.success("Query saved to history.");
    } catch (err: unknown) {
      if (err instanceof QueryApiError && err.status === 429) {
        toast.error("Too many requests. Please wait a moment.", {
          action: {
            label: "Details",
            onClick: () => router.push("/rate-limited"),
          },
        });
      } else {
        const message =
          err instanceof Error ? err.message : "Failed to save query.";
        toast.error(message);
      }
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    if (!initialQueryParam) return;
    const params = new URLSearchParams(window.location.search);
    if (!params.has("query")) return;
    params.delete("query");
    const nextSearch = params.toString();
    window.history.replaceState(
      window.history.state,
      "",
      `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ""}`,
    );
  }, [initialQueryParam]);

  const visualStages = buildVisualPipeline(analysis);
  const stepCount = visualStages.length;
  const clauseCount = analysis?.breakdown?.length ?? 0;
  const optimizationCount = analysis?.optimizationTips?.length ?? 0;

  return (
    <Layout currentPage="/">
      {/* Workbench Hero */}
      <section className="py-10 md:py-14 border-b border-[rgba(31,27,22,0.1)]">
        <div className="container">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            {/* Left Column: Title, Actions & Live Summary */}
            <div className="lg:col-span-5">
              <h1 className="text-[36px] md:text-[44px] leading-[1.08] font-medium tracking-[-0.02em] text-[#1f1b16]">
                Read any SELECT query in plain English
              </h1>
              <p className="mt-4 text-[16px] leading-[1.6] text-[#5e554a] max-w-lg">
                Paste a query into the editor to inspect its clauses, logical
                execution order, and optimization checks locally in your browser.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => handleExplain()}
                  className="btn-primary h-11 px-5 text-[14px]"
                >
                  <Play className="w-4 h-4" strokeWidth={1.5} />
                  <span>Explain query</span>
                </button>
                <button
                  type="button"
                  onClick={handleSample}
                  className="btn-secondary h-11 px-4 text-[14px]"
                >
                  Load sample
                </button>
                <Link
                  href="/examples"
                  className="h-11 px-3 inline-flex items-center text-[14px] font-medium text-[#5e554a] hover:text-[#1f1b16] transition-colors duration-150"
                >
                  Browse examples
                </Link>
              </div>

              {saving && (
                <div className="mt-6">
                  <StatusPageView
                    status="executing"
                    inline
                    title="Executing & Saving Query..."
                    description="Please wait while we store your SQL explanation."
                    progressPercent={70}
                  />
                </div>
              )}

              {showExplanation && analysis?.success && analysis.complexity && (
                <div className="surface-card p-5 mt-8">
                  <div className="flex items-center justify-between gap-3 pb-3 mb-3 border-b border-[rgba(31,27,22,0.08)]">
                    <div className="flex items-center gap-2.5">
                      <h2 className="text-[14px] font-medium text-[#1f1b16]">
                        Plain-English summary
                      </h2>
                      <span
                        className={`text-[12px] font-medium px-2 py-0.5 rounded border ${COMPLEXITY_BADGE_STYLES[analysis.complexity]}`}
                      >
                        {formatComplexityLabel(analysis.complexity)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleSaveQuery}
                      disabled={saving}
                      className="btn-secondary h-8 px-3 text-[13px] disabled:opacity-50"
                    >
                      <Bookmark className="w-3.5 h-3.5" strokeWidth={1.5} />
                      <span>{saving ? "Saving..." : "Save"}</span>
                    </button>
                  </div>
                  <p className="text-[15px] leading-[1.6] text-[#1f1b16]">
                    {analysis.explanation}
                  </p>
                  {analysis.warnings && analysis.warnings.length > 0 && (
                    <div
                      role="note"
                      className="mt-4 rounded-lg border border-[#b45309]/25 bg-[#fffbeb] p-3 text-[13px] leading-[1.5] text-[#92400e]"
                    >
                      <div className="flex items-center gap-1.5 font-medium mb-1">
                        <AlertTriangle
                          className="w-3.5 h-3.5 shrink-0"
                          strokeWidth={1.5}
                        />
                        <span>Parser coverage notice</span>
                      </div>
                      <ul className="space-y-1 list-disc list-inside">
                        {analysis.warnings.map((warning, idx) => (
                          <li key={idx}>{warning}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Right Column: VS Code Dark+ Live SQL Editor */}
            <div className="lg:col-span-7">
              <SqlCodeEditor
                value={sqlQuery}
                onChange={setSqlQuery}
                onExplainShortcut={() => handleExplain()}
              />

              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSqlQuery("");
                      setError(null);
                    }}
                    className="btn-secondary h-9 px-3.5 text-[13px]"
                  >
                    <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.5} />
                    <span>Clear</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSample}
                    className="btn-secondary h-9 px-3 text-[13px]"
                  >
                    Next sample ({sampleIdx + 1}/{SAMPLES.length})
                  </button>
                </div>
                <span className="text-[12px] text-[#7b7266] font-mono">
                  Client-side AST parser
                </span>
              </div>

              {error && (
                <div
                  role="alert"
                  className="mt-4 rounded-xl border border-[#dc2626]/25 bg-[#fef2f2] p-4"
                >
                  <div className="flex items-center gap-2 text-[#b91c1c] font-medium text-[14px] mb-1.5">
                    <AlertTriangle
                      className="w-4 h-4 shrink-0"
                      strokeWidth={1.5}
                    />
                    <span>Unable to parse query</span>
                  </div>
                  <p className="font-mono text-[13px] text-[#991b1b] break-words">
                    {error}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Visual Explainer, Breakdown, Profile & Optimization Notes */}
      {showExplanation && analysis?.success && analysis.complexity && (
        <section id="analysis-results" className="py-12 md:py-16">
          <div className="container space-y-6">
            <SqlVisualExplainer key={analysis.query} analysis={analysis} />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left 7 columns: Clause Breakdown */}
              <div className="lg:col-span-7">
                <div className="surface-card overflow-hidden">
                  <div className="px-5 py-4 border-b border-[rgba(31,27,22,0.08)] flex items-center justify-between">
                    <h2 className="text-[18px] font-medium text-[#1f1b16]">
                      Clause breakdown
                    </h2>
                    <span className="font-mono text-[12px] text-[#7b7266] tabular-nums">
                      {clauseCount} {clauseCount === 1 ? "clause" : "clauses"}
                    </span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-[rgba(31,27,22,0.08)] bg-[#f7f4ee]/70">
                          <th className="px-5 py-3 text-[12px] font-medium text-[#7b7266]">
                            Clause
                          </th>
                          <th className="px-5 py-3 text-[12px] font-medium text-[#7b7266]">
                            Role in query
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {analysis.breakdown?.map((row, idx) => (
                          <tr
                            key={idx}
                            className="border-b last:border-b-0 border-[rgba(31,27,22,0.06)] hover:bg-[#efe9df]/35 transition-colors duration-150"
                          >
                            <td className="px-5 py-3.5 align-top font-mono text-[13px] font-medium text-[#1d4ed8] whitespace-nowrap">
                              {row.clause}
                            </td>
                            <td className="px-5 py-3.5 align-top text-[14px] leading-[1.55] text-[#1f1b16]">
                              {row.meaning}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* Right 5 columns: Query Profile & Optimization Notes */}
              <div className="lg:col-span-5 space-y-6">
                <div className="surface-card p-5">
                  <div className="flex items-center justify-between pb-3 mb-4 border-b border-[rgba(31,27,22,0.08)]">
                    <h2 className="text-[18px] font-medium text-[#1f1b16]">
                      Query profile
                    </h2>
                    <span
                      className={`text-[12px] font-medium px-2 py-0.5 rounded border ${COMPLEXITY_BADGE_STYLES[analysis.complexity]}`}
                    >
                      {formatComplexityLabel(analysis.complexity)}
                    </span>
                  </div>

                  <p className="text-[14px] leading-[1.6] text-[#5e554a] mb-5">
                    {analysis.complexityReason}
                  </p>

                  <div className="grid grid-cols-3 gap-3 pt-4 border-t border-[rgba(31,27,22,0.08)]">
                    <div>
                      <p className="text-[12px] text-[#7b7266]">Clauses</p>
                      <p className="text-[22px] font-medium text-[#1f1b16] tabular-nums mt-0.5">
                        {clauseCount}
                      </p>
                    </div>
                    <div>
                      <p className="text-[12px] text-[#7b7266]">Steps</p>
                      <p className="text-[22px] font-medium text-[#1f1b16] tabular-nums mt-0.5">
                        {stepCount}
                      </p>
                    </div>
                    <div>
                      <p className="text-[12px] text-[#7b7266]">Notes</p>
                      <p className="text-[22px] font-medium text-[#1f1b16] tabular-nums mt-0.5">
                        {optimizationCount}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="surface-card p-5">
                  <div className="flex items-center justify-between pb-3 mb-4 border-b border-[rgba(31,27,22,0.08)]">
                    <h2 className="text-[18px] font-medium text-[#1f1b16]">
                      Optimization notes
                    </h2>
                    <span className="font-mono text-[12px] text-[#7b7266] tabular-nums">
                      {optimizationCount}{" "}
                      {optimizationCount === 1 ? "note" : "notes"}
                    </span>
                  </div>
                  <ul className="space-y-3">
                    {analysis.optimizationTips?.map((tip, idx) => (
                      <li key={idx} className="flex items-start gap-3">
                        <span className="font-mono text-[12px] font-medium text-[#5e554a] bg-[#efe9df] border border-[rgba(31,27,22,0.08)] rounded-md px-2 py-0.5 tabular-nums shrink-0 mt-0.5">
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        <span className="text-[14px] leading-[1.6] text-[#1f1b16]">
                          {tip}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Quiet Closing Strip */}
      <section className="border-t border-[rgba(31,27,22,0.1)] bg-[#efe9df]/55 py-12">
        <div className="container">
          <div className="surface-card p-6 md:p-8 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div>
              <h2 className="text-[22px] font-medium text-[#1f1b16]">
                Keep practicing with real SQL patterns
              </h2>
              <p className="mt-1.5 text-[15px] text-[#5e554a] max-w-xl">
                Compare beginner filters, joins, subqueries, and window
                functions or save queries to your personal dashboard.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                href="/examples"
                className="btn-secondary h-10 px-4 text-[14px]"
              >
                Explore examples
              </Link>
              <Link
                href="/dashboard"
                className="btn-primary h-10 px-4 text-[14px]"
              >
                Open dashboard
              </Link>
            </div>
          </div>
        </div>
      </section>
    </Layout>
  );
}

export default function Home() {
  return (
    <Suspense
      fallback={
        <Layout currentPage="/">
          <WorkbenchSkeleton />
        </Layout>
      }
    >
      <WorkbenchContent />
    </Suspense>
  );
}
