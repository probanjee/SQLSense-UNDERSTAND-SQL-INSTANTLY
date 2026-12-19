"use client";

import { useMemo, useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { SqlCodeBlock } from "@/components/SqlCodeBlock";
import { AnalysisResult } from "@/features/sql/types";
import {
  buildVisualPipeline,
  VisualStage,
} from "@/features/sql/visualPipeline";

interface SqlVisualExplainerProps {
  analysis: AnalysisResult | null;
}

function StageDiagram({ stage }: { stage: VisualStage }) {
  switch (stage.kind) {
    case "cte": {
      const cteName = stage.primaryTable || "cte_result";
      return (
        <svg
          viewBox="0 0 320 176"
          className="w-full h-auto"
          role="img"
          aria-label={`Diagram showing CTE ${cteName} computed before outer query`}
        >
          <rect
            x="22"
            y="22"
            width="130"
            height="128"
            rx="8"
            fill="#fdfbf7"
            stroke="#1f1b16"
            strokeOpacity="0.22"
          />
          <rect
            x="22"
            y="22"
            width="130"
            height="28"
            rx="8"
            fill="#efe9df"
          />
          <text
            x="34"
            y="40"
            fontSize="10.5"
            fontFamily="var(--font-mono)"
            fontWeight="500"
            fill="#1f1b16"
          >
            WITH {cteName.slice(0, 12)}
          </text>
          {[0, 1, 2].map(row => (
            <rect
              key={row}
              x="34"
              y={64 + row * 24}
              width="106"
              height="14"
              rx="4"
              fill="#dbeafe"
              stroke="#1d4ed8"
              strokeOpacity="0.35"
            />
          ))}
          <path
            d="M164 86 H204 M198 80 L206 86 L198 92"
            stroke="#1d4ed8"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
          <rect
            x="216"
            y="40"
            width="82"
            height="92"
            rx="8"
            fill="#eff6ff"
            stroke="#1d4ed8"
            strokeOpacity="0.45"
          />
          <text
            x="257"
            y="82"
            textAnchor="middle"
            fontSize="10.5"
            fontFamily="var(--font-mono)"
            fontWeight="500"
            fill="#1d4ed8"
          >
            {cteName.slice(0, 11)}
          </text>
          <text
            x="257"
            y="99"
            textAnchor="middle"
            fontSize="9.5"
            fontFamily="var(--font-mono)"
            fill="#5e554a"
          >
            temp rows
          </text>
        </svg>
      );
    }

    case "from": {
      const table = stage.primaryTable || "table";
      return (
        <svg
          viewBox="0 0 320 176"
          className="w-full h-auto"
          role="img"
          aria-label={`Diagram showing rows loaded from ${table}`}
        >
          <rect
            x="24"
            y="18"
            width="180"
            height="136"
            rx="8"
            fill="#fdfbf7"
            stroke="#1f1b16"
            strokeOpacity="0.22"
          />
          <rect
            x="24"
            y="18"
            width="180"
            height="30"
            rx="8"
            fill="#efe9df"
          />
          <line
            x1="24"
            y1="48"
            x2="204"
            y2="48"
            stroke="#1f1b16"
            strokeOpacity="0.16"
          />
          <text
            x="38"
            y="38"
            fontSize="11"
            fontFamily="var(--font-mono)"
            fontWeight="500"
            fill="#1f1b16"
          >
            {table.slice(0, 20)}
          </text>
          {[0, 1, 2, 3].map(row => {
            const y = 60 + row * 22;
            return (
              <g key={row}>
                <rect
                  x="36"
                  y={y}
                  width="156"
                  height="14"
                  rx="4"
                  fill="#dbeafe"
                  stroke="#1d4ed8"
                  strokeOpacity="0.35"
                />
                <circle cx="46" cy={y + 7} r="2.5" fill="#1d4ed8" />
              </g>
            );
          })}
          <path
            d="M214 86 H254 M248 80 L256 86 L248 92"
            stroke="#1d4ed8"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
          <rect
            x="264"
            y="56"
            width="36"
            height="60"
            rx="6"
            fill="#eff6ff"
            stroke="#1d4ed8"
            strokeOpacity="0.4"
          />
          <text
            x="282"
            y="90"
            textAnchor="middle"
            fontSize="10"
            fontFamily="var(--font-mono)"
            fill="#1d4ed8"
          >
            rows
          </text>
        </svg>
      );
    }

    case "join": {
      const leftName = stage.primaryTable || "left";
      const rightName = stage.joinTable || "right";
      const isLeft = stage.joinType === "LEFT" || stage.joinType === "FULL";
      return (
        <svg
          viewBox="0 0 320 176"
          className="w-full h-auto"
          role="img"
          aria-label={`Diagram showing ${stage.joinType} JOIN between ${leftName} and ${rightName}`}
        >
          {/* Left table */}
          <rect
            x="16"
            y="22"
            width="112"
            height="128"
            rx="8"
            fill="#fdfbf7"
            stroke="#1f1b16"
            strokeOpacity="0.22"
          />
          <text
            x="26"
            y="40"
            fontSize="11"
            fontFamily="var(--font-mono)"
            fill="#1f1b16"
          >
            {leftName.slice(0, 12)}
          </text>
          <line
            x1="16"
            y1="48"
            x2="128"
            y2="48"
            stroke="#1f1b16"
            strokeOpacity="0.14"
          />
          {[0, 1, 2].map(row => {
            const y = 60 + row * 26;
            const kept = row < 2 || isLeft;
            return (
              <rect
                key={row}
                x="26"
                y={y}
                width="92"
                height="16"
                rx="4"
                fill={kept ? "#dbeafe" : "#efe9df"}
                stroke={kept ? "#1d4ed8" : "#1f1b16"}
                strokeOpacity={kept ? "0.45" : "0.14"}
              />
            );
          })}

          {/* Right table */}
          <rect
            x="192"
            y="22"
            width="112"
            height="128"
            rx="8"
            fill="#fdfbf7"
            stroke="#1f1b16"
            strokeOpacity="0.22"
          />
          <text
            x="202"
            y="40"
            fontSize="11"
            fontFamily="var(--font-mono)"
            fill="#1f1b16"
          >
            {rightName.slice(0, 12)}
          </text>
          <line
            x1="192"
            y1="48"
            x2="304"
            y2="48"
            stroke="#1f1b16"
            strokeOpacity="0.14"
          />
          {[0, 1, 2].map(row => {
            const y = 60 + row * 26;
            const matched = row < 2;
            return (
              <rect
                key={row}
                x="202"
                y={y}
                width="92"
                height="16"
                rx="4"
                fill={matched ? "#dbeafe" : "#efe9df"}
                stroke={matched ? "#1d4ed8" : "#1f1b16"}
                strokeOpacity={matched ? "0.45" : "0.14"}
                strokeDasharray={matched ? undefined : "3 3"}
              />
            );
          })}

          {/* Join links */}
          <line
            x1="118"
            y1="68"
            x2="202"
            y2="68"
            stroke="#1d4ed8"
            strokeWidth="1.5"
          />
          <line
            x1="118"
            y1="94"
            x2="202"
            y2="94"
            stroke="#1d4ed8"
            strokeWidth="1.5"
          />
          {isLeft && (
            <line
              x1="118"
              y1="120"
              x2="190"
              y2="120"
              stroke="#1d4ed8"
              strokeWidth="1.25"
              strokeDasharray="3 3"
            />
          )}
          <rect
            x="130"
            y="148"
            width="60"
            height="18"
            rx="4"
            fill="#eff6ff"
            stroke="#1d4ed8"
            strokeOpacity="0.3"
          />
          <text
            x="160"
            y="160"
            textAnchor="middle"
            fontSize="10"
            fontFamily="var(--font-mono)"
            fill="#1d4ed8"
          >
            {stage.joinType}
          </text>
        </svg>
      );
    }

    case "where":
    case "having": {
      const label = stage.kind === "having" ? "group predicate" : "row predicate";
      return (
        <svg
          viewBox="0 0 320 176"
          className="w-full h-auto"
          role="img"
          aria-label={`Diagram showing ${label} filtering`}
        >
          {[0, 1, 2, 3].map(row => {
            const y = 26 + row * 32;
            const passes = row === 0 || row === 2;
            return (
              <g key={row}>
                <rect
                  x="22"
                  y={y}
                  width="112"
                  height="20"
                  rx="5"
                  fill={passes ? "#dbeafe" : "#efe9df"}
                  stroke={passes ? "#1d4ed8" : "#1f1b16"}
                  strokeOpacity={passes ? "0.45" : "0.14"}
                />
                <line
                  x1="138"
                  y1={y + 10}
                  x2={passes ? 206 : 162}
                  y2={y + 10}
                  stroke={passes ? "#1d4ed8" : "#9ca3af"}
                  strokeWidth="1.5"
                  strokeDasharray={passes ? undefined : "3 3"}
                />
                {passes && (
                  <rect
                    x="212"
                    y={y}
                    width="86"
                    height="20"
                    rx="5"
                    fill="#eff6ff"
                    stroke="#1d4ed8"
                    strokeOpacity="0.45"
                  />
                )}
              </g>
            );
          })}
          <line
            x1="170"
            y1="16"
            x2="170"
            y2="156"
            stroke="#1f1b16"
            strokeOpacity="0.24"
            strokeDasharray="4 3"
          />
          <text
            x="170"
            y="168"
            textAnchor="middle"
            fontSize="10"
            fontFamily="var(--font-mono)"
            fill="#5e554a"
          >
            {label}
          </text>
        </svg>
      );
    }

    case "groupby": {
      return (
        <svg
          viewBox="0 0 320 176"
          className="w-full h-auto"
          role="img"
          aria-label="Diagram showing rows collapsing into grouped key buckets"
        >
          {[0, 1, 2, 3].map(row => {
            const y = 24 + row * 32;
            const groupA = row < 2;
            return (
              <g key={row}>
                <rect
                  x="20"
                  y={y}
                  width="96"
                  height="20"
                  rx="5"
                  fill={groupA ? "#dbeafe" : "#efe9df"}
                  stroke={groupA ? "#1d4ed8" : "#1f1b16"}
                  strokeOpacity={groupA ? "0.45" : "0.2"}
                />
                <path
                  d={`M120 ${y + 10} C155 ${y + 10}, 160 ${groupA ? 52 : 116}, 194 ${groupA ? 52 : 116}`}
                  fill="none"
                  stroke={groupA ? "#1d4ed8" : "#7b7266"}
                  strokeWidth="1.4"
                />
              </g>
            );
          })}
          <rect
            x="198"
            y="32"
            width="102"
            height="42"
            rx="8"
            fill="#eff6ff"
            stroke="#1d4ed8"
            strokeOpacity="0.45"
          />
          <text
            x="249"
            y="57"
            textAnchor="middle"
            fontSize="11"
            fontFamily="var(--font-mono)"
            fill="#1d4ed8"
          >
            group A
          </text>
          <rect
            x="198"
            y="96"
            width="102"
            height="42"
            rx="8"
            fill="#f7f4ee"
            stroke="#1f1b16"
            strokeOpacity="0.2"
          />
          <text
            x="249"
            y="121"
            textAnchor="middle"
            fontSize="11"
            fontFamily="var(--font-mono)"
            fill="#5e554a"
          >
            group B
          </text>
        </svg>
      );
    }

    case "select": {
      const cols = stage.columns?.length ? stage.columns : ["*"];
      return (
        <svg
          viewBox="0 0 320 176"
          className="w-full h-auto"
          role="img"
          aria-label="Diagram showing output column projection"
        >
          <rect
            x="20"
            y="24"
            width="280"
            height="126"
            rx="8"
            fill="#fdfbf7"
            stroke="#1f1b16"
            strokeOpacity="0.18"
          />
          <text
            x="32"
            y="44"
            fontSize="11"
            fontFamily="var(--font-mono)"
            fill="#5e554a"
          >
            output columns ({cols.length})
          </text>
          <line
            x1="20"
            y1="54"
            x2="300"
            y2="54"
            stroke="#1f1b16"
            strokeOpacity="0.12"
          />
          {cols.slice(0, 3).map((col, idx) => {
            const x = 32 + idx * 88;
            return (
              <g key={col + idx}>
                <rect
                  x={x}
                  y="66"
                  width="78"
                  height="70"
                  rx="6"
                  fill="#eff6ff"
                  stroke="#1d4ed8"
                  strokeOpacity="0.4"
                />
                <text
                  x={x + 39}
                  y="84"
                  textAnchor="middle"
                  fontSize="10"
                  fontFamily="var(--font-mono)"
                  fill="#1d4ed8"
                >
                  {col.slice(0, 10)}
                </text>
                <line
                  x1={x + 10}
                  y1="96"
                  x2={x + 68}
                  y2="96"
                  stroke="#1d4ed8"
                  strokeOpacity="0.28"
                />
                <line
                  x1={x + 10}
                  y1="110"
                  x2={x + 68}
                  y2="110"
                  stroke="#1d4ed8"
                  strokeOpacity="0.28"
                />
                <line
                  x1={x + 10}
                  y1="124"
                  x2={x + 68}
                  y2="124"
                  stroke="#1d4ed8"
                  strokeOpacity="0.28"
                />
              </g>
            );
          })}
        </svg>
      );
    }

    case "distinct": {
      return (
        <svg
          viewBox="0 0 320 176"
          className="w-full h-auto"
          role="img"
          aria-label="Diagram showing DISTINCT removing duplicate rows"
        >
          {[
            { y: 24, label: "A", dup: false },
            { y: 54, label: "A (dup)", dup: true },
            { y: 84, label: "B", dup: false },
            { y: 114, label: "B (dup)", dup: true },
          ].map((row, idx) => (
            <g key={idx}>
              <rect
                x="26"
                y={row.y}
                width="96"
                height="20"
                rx="5"
                fill={row.dup ? "#efe9df" : "#dbeafe"}
                stroke={row.dup ? "#1f1b16" : "#1d4ed8"}
                strokeOpacity={row.dup ? "0.18" : "0.45"}
                strokeDasharray={row.dup ? "3 3" : undefined}
              />
              <text
                x="74"
                y={row.y + 14}
                textAnchor="middle"
                fontSize="10"
                fontFamily="var(--font-mono)"
                fill={row.dup ? "#7b7266" : "#1d4ed8"}
              >
                {row.label}
              </text>
            </g>
          ))}
          <path
            d="M138 86 H176 M170 80 L178 86 L170 92"
            stroke="#1d4ed8"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
          <rect
            x="192"
            y="38"
            width="102"
            height="96"
            rx="8"
            fill="#fdfbf7"
            stroke="#1f1b16"
            strokeOpacity="0.18"
          />
          {[0, 1].map(idx => (
            <g key={idx}>
              <rect
                x="206"
                y={58 + idx * 34}
                width="74"
                height="22"
                rx="5"
                fill="#dbeafe"
                stroke="#1d4ed8"
                strokeOpacity="0.45"
              />
              <text
                x="243"
                y={73 + idx * 34}
                textAnchor="middle"
                fontSize="10"
                fontFamily="var(--font-mono)"
                fill="#1d4ed8"
              >
                {idx === 0 ? "unique A" : "unique B"}
              </text>
            </g>
          ))}
        </svg>
      );
    }

    case "orderby": {
      const widths = stage.sortDirection === "DESC" ? [210, 165, 118, 72] : [72, 118, 165, 210];
      return (
        <svg
          viewBox="0 0 320 176"
          className="w-full h-auto"
          role="img"
          aria-label={`Diagram showing ${stage.sortDirection || "ASC"} row sorting`}
        >
          {widths.map((w, idx) => (
            <g key={idx}>
              <rect
                x="30"
                y={26 + idx * 32}
                width={w}
                height="20"
                rx="5"
                fill={idx === 0 ? "#dbeafe" : "#efe9df"}
                stroke={idx === 0 ? "#1d4ed8" : "#1f1b16"}
                strokeOpacity={idx === 0 ? "0.5" : "0.18"}
              />
            </g>
          ))}
          <text
            x="275"
            y="92"
            textAnchor="middle"
            fontSize="11"
            fontFamily="var(--font-mono)"
            fill="#1d4ed8"
          >
            {stage.sortDirection || "ASC"}
          </text>
        </svg>
      );
    }

    case "limit": {
      return (
        <svg
          viewBox="0 0 320 176"
          className="w-full h-auto"
          role="img"
          aria-label={`Diagram showing LIMIT ${stage.limitValue || "N"} row cap`}
        >
          {[0, 1, 2, 3].map(row => {
            const y = 24 + row * 32;
            const kept = row < 2;
            return (
              <rect
                key={row}
                x="32"
                y={y}
                width="200"
                height="20"
                rx="5"
                fill={kept ? "#dbeafe" : "#efe9df"}
                stroke={kept ? "#1d4ed8" : "#1f1b16"}
                strokeOpacity={kept ? "0.45" : "0.14"}
                strokeDasharray={kept ? undefined : "3 3"}
              />
            );
          })}
          <line
            x1="20"
            y1="82"
            x2="296"
            y2="82"
            stroke="#1d4ed8"
            strokeWidth="1.5"
            strokeDasharray="4 3"
          />
          <text
            x="266"
            y="56"
            textAnchor="middle"
            fontSize="11"
            fontFamily="var(--font-mono)"
            fill="#1d4ed8"
          >
            keep {stage.limitValue || "N"}
          </text>
        </svg>
      );
    }
  }
}

/**
 * Interactive visual query execution explainer showing written SQL order vs
 * planner execution order and an SVG transformation diagram per stage.
 */
export function SqlVisualExplainer({ analysis }: SqlVisualExplainerProps) {
  const stages = useMemo(() => buildVisualPipeline(analysis), [analysis]);
  const [activeIndex, setActiveIndex] = useState(0);

  if (stages.length === 0) {
    return null;
  }

  const safeIndex = Math.min(activeIndex, stages.length - 1);
  const currentStage = stages[safeIndex];

  return (
    <div className="surface-card overflow-hidden">
      {/* Header Bar */}
      <div className="px-5 py-4 border-b border-[rgba(31,27,22,0.08)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-[18px] font-medium text-[#1f1b16]">
            Visual query explainer
          </h2>
          <p className="text-[13px] text-[#5e554a] mt-0.5">
            Click any stage to trace how the database evaluates your query step by step
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveIndex(Math.max(0, safeIndex - 1))}
            disabled={safeIndex === 0}
            className="btn-secondary h-8 px-2.5 text-[12px] disabled:opacity-40"
            aria-label="Previous execution stage"
          >
            <ChevronLeft className="w-4 h-4" strokeWidth={1.5} />
            <span>Prev</span>
          </button>
          <span className="font-mono text-[12px] text-[#5e554a] tabular-nums px-1">
            {String(safeIndex + 1).padStart(2, "0")} /{" "}
            {String(stages.length).padStart(2, "0")}
          </span>
          <button
            type="button"
            onClick={() =>
              setActiveIndex(Math.min(stages.length - 1, safeIndex + 1))
            }
            disabled={safeIndex === stages.length - 1}
            className="btn-secondary h-8 px-2.5 text-[12px] disabled:opacity-40"
            aria-label="Next execution stage"
          >
            <span>Next</span>
            <ChevronRight className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>
      </div>

      {/* Horizontal Execution Stage Rail */}
      <div className="px-5 py-4 border-b border-[rgba(31,27,22,0.08)] bg-[#f7f4ee]/60 overflow-x-auto">
        <div className="flex items-center gap-2 min-w-max">
          {stages.map((stage, idx) => {
            const isSelected = idx === safeIndex;
            return (
              <div key={`${stage.kind}-${idx}`} className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-current={isSelected ? "step" : undefined}
                  className={`group px-3 py-2 rounded-lg border text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1d4ed8]/40 ${
                    isSelected
                      ? "bg-[#efe9df] text-[#1f1b16] border-[#1f1b16]/35 hover:bg-[#1d4ed8] hover:text-white hover:border-[#1d4ed8]"
                      : "bg-[#fdfbf7] text-[#1f1b16] border-[rgba(31,27,22,0.12)] hover:bg-[#1d4ed8] hover:text-white hover:border-[#1d4ed8]"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`font-mono text-[11px] tabular-nums transition-colors duration-150 ${
                        isSelected
                          ? "text-[#1f1b16]/75 group-hover:text-white/80"
                          : "text-[#7b7266] group-hover:text-white/80"
                      }`}
                    >
                      {String(stage.stepNumber).padStart(2, "0")}
                    </span>
                    <span className="font-mono text-[12px] font-medium">
                      {stage.badge}
                    </span>
                  </div>
                </button>
                {idx < stages.length - 1 && (
                  <ArrowRight
                    className="w-3.5 h-3.5 text-[#7b7266] shrink-0"
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Active Stage Inspector */}
      <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-7 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[12px] text-[#1f1b16] bg-[#efe9df] border border-[rgba(31,27,22,0.14)] px-2 py-0.5 rounded-md tabular-nums">
              Execution step {currentStage.stepNumber}
            </span>
            <span className="font-mono text-[12px] text-[#5e554a] bg-[#efe9df] border border-[rgba(31,27,22,0.08)] px-2 py-0.5 rounded-md tabular-nums">
              Written position #{currentStage.writtenPosition}
            </span>
          </div>

          <h3 className="text-[18px] font-medium text-[#1f1b16]">
            {currentStage.title}
          </h3>

          <SqlCodeBlock code={currentStage.clause} />

          <p className="text-[14px] leading-[1.6] text-[#5e554a]">
            {currentStage.meaning}
          </p>
        </div>

        <div className="lg:col-span-5 rounded-xl bg-[#f7f4ee] border border-[rgba(31,27,22,0.08)] p-4">
          <StageDiagram stage={currentStage} />
        </div>
      </div>
    </div>
  );
}
