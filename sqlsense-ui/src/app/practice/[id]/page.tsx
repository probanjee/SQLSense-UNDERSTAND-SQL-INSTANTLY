"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Database,
  Eye,
  EyeOff,
  Lightbulb,
  Play,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import Layout from "@/components/Layout";
import { PracticeQuestionSkeleton } from "@/components/Skeletons";
import { SqlCodeBlock } from "@/components/SqlCodeBlock";
import { SqlCodeEditor } from "@/components/SqlCodeEditor";
import { SqlVisualExplainer } from "@/components/SqlVisualExplainer";
import { StatusPageView } from "@/components/StatusPageView";
import { useAuth } from "@/features/auth/AuthContext";
import {
  loadPracticeProgress,
  savePracticeQuestionProgress,
} from "@/features/practice/progressService";
import {
  ALL_PRACTICE_QUESTIONS,
  getPracticeQuestionById,
} from "@/features/practice/questions";
import {
  PracticeQuestion,
  PracticeValidationResult,
} from "@/features/practice/types";
import { validatePracticeSolution } from "@/features/practice/validator";
import { analyzeSql } from "@/features/sql/analyzeSql";
import { AnalysisResult } from "@/features/sql/types";

const DIFFICULTY_BADGE = {
  EASY: "bg-[#ecfdf5] text-[#15803d] border-[#bbf7d0]",
  INTERMEDIATE: "bg-[#fffbeb] text-[#b45309] border-[#fde68a]",
  HARD: "bg-[#fef2f2] text-[#b91c1c] border-[#fecaca]",
} as const;

function buildStarterSql(question: PracticeQuestion): string {
  const firstTable = question.tables[0]?.name || "users";
  return `SELECT *\nFROM ${firstTable}\nLIMIT 10;`;
}

function PracticeSolverWorkspace({
  question,
  isSolved,
  isAuthenticated,
  onProgressUpdated,
}: {
  question: PracticeQuestion;
  isSolved: boolean;
  isAuthenticated: boolean;
  onProgressUpdated: (nextSolvedIds: number[]) => void;
}) {
  const [sqlInput, setSqlInput] = useState(() => buildStarterSql(question));
  const [validation, setValidation] =
    useState<PracticeValidationResult | null>(null);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [showSolution, setShowSolution] = useState(false);
  const [savingProgress, setSavingProgress] = useState(false);

  const handleCheckSolution = async () => {
    const checkResult = validatePracticeSolution(sqlInput, question);
    setValidation(checkResult);

    const explainResult = analyzeSql(sqlInput);
    setAnalysis(explainResult);

    if (checkResult.passed) {
      toast.success(`Question #${question.id} passed!`);
      if (!isSolved) {
        try {
          setSavingProgress(true);
          const next = await savePracticeQuestionProgress(
            question.id,
            true,
            isAuthenticated,
          );
          onProgressUpdated(next);
        } catch (err) {
          toast.error(
            err instanceof Error
              ? err.message
              : "Solved locally, but failed to save progress to server.",
          );
        } finally {
          setSavingProgress(false);
        }
      }
    } else {
      toast.info("Review the AST checklist to refine your query.");
    }
  };

  const handleExplainOnly = () => {
    const explainResult = analyzeSql(sqlInput);
    setAnalysis(explainResult);
    if (!explainResult.success) {
      toast.error(explainResult.error || "Unable to parse SQL query.");
    }
  };

  const handleToggleSolved = async () => {
    try {
      setSavingProgress(true);
      const next = await savePracticeQuestionProgress(
        question.id,
        !isSolved,
        isAuthenticated,
      );
      onProgressUpdated(next);
      toast.success(
        !isSolved
          ? `Marked #${question.id} as solved.`
          : `Reset #${question.id} back to unsolved.`,
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not update status.",
      );
    } finally {
      setSavingProgress(false);
    }
  };

  const handleUseSolution = () => {
    setSqlInput(question.solutionSql);
    setValidation(null);
    setAnalysis(analyzeSql(question.solutionSql));
  };

  const prevId = question.id > 1 ? question.id - 1 : null;
  const nextId =
    question.id < ALL_PRACTICE_QUESTIONS.length ? question.id + 1 : null;

  return (
    <div className="container space-y-6">
      {/* Breadcrumb & Question Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[rgba(31,27,22,0.1)]">
        <div className="flex items-center gap-3 flex-wrap">
          <Link
            href="/practice"
            className="btn-secondary h-8 px-3 text-[13px] gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" strokeWidth={1.5} />
            <span>Practice Arena</span>
          </Link>

          <span className="font-mono text-[13px] font-medium text-[#5e554a] tabular-nums">
            #{String(question.id).padStart(3, "0")} / 300
          </span>

          <span
            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-mono border ${DIFFICULTY_BADGE[question.difficulty]}`}
          >
            {question.difficulty}
          </span>

          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] bg-[#efe9df] text-[#5e554a]">
            {question.category}
          </span>

          {isSolved && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[12px] font-medium bg-[#ecfdf5] text-[#15803d] border border-[#bbf7d0]">
              <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={1.5} />
              Solved
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {prevId && (
            <Link
              href={`/practice/${prevId}`}
              className="btn-secondary h-8 px-3 text-[13px] gap-1"
            >
              <ChevronLeft className="w-4 h-4" strokeWidth={1.5} />
              <span>Prev</span>
            </Link>
          )}
          {nextId && (
            <Link
              href={`/practice/${nextId}`}
              className="btn-secondary h-8 px-3 text-[13px] gap-1"
            >
              <span>Next</span>
              <ChevronRight className="w-4 h-4" strokeWidth={1.5} />
            </Link>
          )}
        </div>
      </div>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Prompt, Schemas, Hint & Solution */}
        <div className="lg:col-span-5 space-y-5">
          <section className="surface-card p-6 space-y-4">
            <h1 className="text-[22px] font-medium text-[#1f1b16] leading-snug">
              {question.title}
            </h1>
            <p className="text-[14px] text-[#3a332b] leading-[1.65]">
              {question.prompt}
            </p>
          </section>

          <section className="surface-card p-5 space-y-3">
            <div className="flex items-center gap-2 text-[13px] font-medium text-[#1f1b16]">
              <Database className="w-4 h-4 text-[#1d4ed8]" strokeWidth={1.5} />
              <span>Available Schemas</span>
            </div>

            <div className="space-y-3">
              {question.tables.map((table) => (
                <div
                  key={table.name}
                  className="p-3 rounded-lg bg-[#f7f4ee] border border-[rgba(31,27,22,0.08)]"
                >
                  <div className="font-mono text-[13px] font-semibold text-[#1f1b16] mb-2">
                    {table.name}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {table.columns.map((col) => (
                      <span
                        key={col}
                        className="font-mono text-[11px] px-2 py-0.5 rounded bg-[#fdfbf7] border border-[rgba(31,27,22,0.12)] text-[#5e554a]"
                      >
                        {col}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Hint Drawer */}
          <section className="surface-card p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setShowHint((v) => !v)}
                className="btn-secondary h-8 px-3 text-[13px] gap-1.5"
              >
                <Lightbulb className="w-4 h-4" strokeWidth={1.5} />
                <span>{showHint ? "Hide hint" : "Show hint"}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowSolution((v) => !v)}
                className="btn-secondary h-8 px-3 text-[13px] gap-1.5"
              >
                {showSolution ? (
                  <EyeOff className="w-4 h-4" strokeWidth={1.5} />
                ) : (
                  <Eye className="w-4 h-4" strokeWidth={1.5} />
                )}
                <span>{showSolution ? "Hide solution" : "View solution"}</span>
              </button>
            </div>

            {showHint && (
              <div className="p-3 rounded-lg bg-[#fffbeb] border border-[#fde68a] text-[13px] text-[#78350f] leading-[1.55]">
                {question.hint}
              </div>
            )}

            {showSolution && (
              <div className="space-y-2.5 pt-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] uppercase tracking-[0.04em] text-[#7b7266]">
                    Reference SQL Solution
                  </span>
                  <button
                    type="button"
                    onClick={handleUseSolution}
                    className="inline-flex items-center gap-1 text-[12px] font-medium text-[#1d4ed8] hover:underline"
                  >
                    <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
                    Load into editor
                  </button>
                </div>
                <SqlCodeBlock code={question.solutionSql} />
              </div>
            )}
          </section>
        </div>

        {/* Right Column: Live Editor, Validator & Explainer */}
        <div className="lg:col-span-7 space-y-5">
          <div className="surface-card p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[12px] text-[#5e554a]">
                Write your SELECT query (Ctrl/Cmd + Enter to check)
              </span>

              <button
                type="button"
                disabled={savingProgress}
                onClick={handleToggleSolved}
                className="text-[12px] font-medium text-[#5e554a] hover:text-[#1d4ed8] disabled:opacity-50"
              >
                {isSolved ? "Mark unsolved" : "Mark solved manually"}
              </button>
            </div>

            <SqlCodeEditor
              value={sqlInput}
              onChange={setSqlInput}
              onExplainShortcut={handleCheckSolution}
              placeholder="Write your SQL SELECT query here..."
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCheckSolution}
                  className="btn-primary h-9 px-4 text-[14px] gap-1.5"
                >
                  <Play className="w-4 h-4" strokeWidth={1.5} />
                  <span>Check Solution</span>
                </button>

                <button
                  type="button"
                  onClick={handleExplainOnly}
                  className="btn-secondary h-9 px-3.5 text-[14px] gap-1.5"
                >
                  <Sparkles className="w-4 h-4" strokeWidth={1.5} />
                  <span>Explain Query</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSqlInput(buildStarterSql(question));
                  setValidation(null);
                  setAnalysis(null);
                }}
                className="btn-secondary h-9 px-3 text-[13px] gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>Reset</span>
              </button>
            </div>
          </div>

          {/* AST Solution Grading Panel */}
          {validation && validation.passed && (
            <StatusPageView
              status="success"
              inline
              title="Query Executed Successfully!"
              description={validation.message}
              ctaLabel="View Results"
              onAction={() =>
                document
                  .getElementById("analysis-results")
                  ?.scrollIntoView({ behavior: "smooth" })
              }
            />
          )}

          {validation && (
            <section
              className={`surface-card p-5 space-y-3 border ${
                validation.passed
                  ? "border-[#86efac] bg-[#f0fdf4]"
                  : "border-[#fed7aa] bg-[#fffbeb]"
              }`}
            >
              <div className="flex items-start gap-2.5">
                {validation.passed ? (
                  <CheckCircle2
                    className="w-5 h-5 text-[#15803d] shrink-0 mt-0.5"
                    strokeWidth={1.5}
                  />
                ) : (
                  <AlertCircle
                    className="w-5 h-5 text-[#b45309] shrink-0 mt-0.5"
                    strokeWidth={1.5}
                  />
                )}
                <div>
                  <h2 className="text-[15px] font-medium text-[#1f1b16]">
                    {validation.passed
                      ? "Correct structure — Challenge solved!"
                      : "Keep refining your query"}
                  </h2>
                  <p className="text-[13px] text-[#3a332b] mt-0.5">
                    {validation.message}
                  </p>
                </div>
              </div>

              {validation.checks.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
                  {validation.checks.map((check) => (
                    <div
                      key={check.label}
                      className={`px-3 py-2 rounded-md text-[12px] flex items-center gap-2 border ${
                        check.passed
                          ? "bg-[#fdfbf7] border-[#bbf7d0] text-[#15803d]"
                          : "bg-[#fdfbf7] border-[#fed7aa] text-[#9a3412]"
                      }`}
                    >
                      {check.passed ? (
                        <CheckCircle2
                          className="w-3.5 h-3.5 shrink-0"
                          strokeWidth={1.5}
                        />
                      ) : (
                        <AlertCircle
                          className="w-3.5 h-3.5 shrink-0"
                          strokeWidth={1.5}
                        />
                      )}
                      <span>{check.label}</span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Live Plain-English Summary + Visual Execution Explainer */}
          {analysis && analysis.success && (
            <div id="analysis-results" className="space-y-5">
              <section className="surface-card p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-[16px] font-medium text-[#1f1b16]">
                    Plain-English Summary
                  </h2>
                  {analysis.complexity && (
                    <span className="font-mono text-[11px] px-2 py-0.5 rounded-full bg-[#efe9df] text-[#5e554a]">
                      {analysis.complexity}
                    </span>
                  )}
                </div>
                <p className="text-[14px] text-[#3a332b] leading-[1.6]">
                  {analysis.explanation}
                </p>

                {analysis.breakdown && analysis.breakdown.length > 0 && (
                  <div className="pt-2 space-y-2">
                    {analysis.breakdown.map((item, idx) => (
                      <div
                        key={`${item.clause}-${idx}`}
                        className="p-2.5 rounded-md bg-[#f7f4ee] border border-[rgba(31,27,22,0.08)] flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-3"
                      >
                        <span className="font-mono text-[11px] font-semibold text-[#1d4ed8] shrink-0 min-w-[110px]">
                          {item.clause}
                        </span>
                        <span className="text-[13px] text-[#3a332b]">
                          {item.meaning}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <SqlVisualExplainer analysis={analysis} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function PracticeQuestionPage() {
  const params = useParams<{ id: string }>();
  const { user, loading: authLoading } = useAuth();
  const [solvedIds, setSolvedIds] = useState<number[]>([]);

  const numericId = Number.parseInt(String(params?.id ?? ""), 10);
  const question = Number.isFinite(numericId)
    ? getPracticeQuestionById(numericId)
    : null;

  useEffect(() => {
    if (authLoading) return;
    let cancelled = false;

    (async () => {
      const ids = await loadPracticeProgress(Boolean(user));
      if (!cancelled) {
        setSolvedIds(ids);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authLoading, user]);

  if (authLoading) {
    return (
      <Layout currentPage="/practice">
        <PracticeQuestionSkeleton />
      </Layout>
    );
  }

  return (
    <Layout currentPage="/practice">
      <div className="py-8 md:py-12">
        {question ? (
          <PracticeSolverWorkspace
            key={question.id}
            question={question}
            isSolved={solvedIds.includes(question.id)}
            isAuthenticated={Boolean(user)}
            onProgressUpdated={setSolvedIds}
          />
        ) : (
          <StatusPageView
            status="404"
            title="Practice Question Not Found"
            description="Questions are numbered from #1 to #300 across Easy, Intermediate, and Hard tracks."
            ctaLabel="Back to Practice Arena"
            ctaHref="/practice"
          />
        )}
      </div>
    </Layout>
  );
}
