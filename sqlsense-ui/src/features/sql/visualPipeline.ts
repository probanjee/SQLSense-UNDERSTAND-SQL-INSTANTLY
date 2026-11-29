import { AnalysisResult, ClauseBreakdown } from "./types";

export type PipelineStageKind =
  | "from"
  | "join"
  | "where"
  | "groupby"
  | "having"
  | "select"
  | "orderby"
  | "limit";

export interface VisualStage {
  stepNumber: number;
  writtenPosition: number;
  kind: PipelineStageKind;
  badge: string;
  title: string;
  clause: string;
  meaning: string;
  primaryTable?: string;
  joinTable?: string;
  joinType?: "INNER" | "LEFT" | "RIGHT" | "FULL" | "CROSS";
  columns?: string[];
  sortDirection?: "ASC" | "DESC";
  limitValue?: string;
  hasAggregate?: boolean;
}

interface TaggedClause {
  writtenPosition: number;
  kind: PipelineStageKind;
  item: ClauseBreakdown;
}

function classifyClause(clause: string): PipelineStageKind {
  const upper = clause.trim().toUpperCase();
  if (upper.startsWith("FROM ")) return "from";
  if (upper.includes("JOIN ")) return "join";
  if (upper.startsWith("WHERE ")) return "where";
  if (upper.startsWith("GROUP BY ")) return "groupby";
  if (upper.startsWith("HAVING ")) return "having";
  if (upper.startsWith("ORDER BY ")) return "orderby";
  if (upper.startsWith("LIMIT ")) return "limit";
  return "select";
}

const EXECUTION_PRIORITY: Record<PipelineStageKind, number> = {
  from: 1,
  join: 2,
  where: 3,
  groupby: 4,
  having: 5,
  select: 6,
  orderby: 7,
  limit: 8,
};

function parseTableName(clause: string, prefixPattern: RegExp): string | undefined {
  const stripped = clause.replace(prefixPattern, "").trim();
  const token = stripped.split(/\s+/)[0];
  return token || undefined;
}

function extractJoinType(
  clause: string,
): "INNER" | "LEFT" | "RIGHT" | "FULL" | "CROSS" {
  const upper = clause.toUpperCase();
  if (upper.startsWith("LEFT")) return "LEFT";
  if (upper.startsWith("RIGHT")) return "RIGHT";
  if (upper.startsWith("FULL")) return "FULL";
  if (upper.startsWith("CROSS")) return "CROSS";
  return "INNER";
}

function extractSelectColumns(clause: string): string[] {
  const raw = clause.replace(/^SELECT\s+/i, "").trim();
  if (!raw) return ["*"];
  return raw
    .split(",")
    .map(part => part.trim())
    .filter(Boolean)
    .slice(0, 5);
}

/**
 * Converts parsed SQL clause breakdowns into ordered visual execution stages.
 */
export function buildVisualPipeline(analysis: AnalysisResult | null): VisualStage[] {
  if (!analysis?.success || !analysis.breakdown || analysis.breakdown.length === 0) {
    return [];
  }

  const hasAggregate = (analysis.flowSteps ?? []).some(step =>
    step.toUpperCase().includes("AGGREGATE"),
  );

  const tagged: TaggedClause[] = analysis.breakdown.map((item, idx) => ({
    writtenPosition: idx + 1,
    kind: classifyClause(item.clause),
    item,
  }));

  tagged.sort((a, b) => {
    const diff = EXECUTION_PRIORITY[a.kind] - EXECUTION_PRIORITY[b.kind];
    return diff !== 0 ? diff : a.writtenPosition - b.writtenPosition;
  });

  const primaryFrom = tagged.find(entry => entry.kind === "from");
  const primaryTable = primaryFrom
    ? parseTableName(primaryFrom.item.clause, /^FROM\s+/i)
    : undefined;

  return tagged.map((entry, idx) => {
    const { kind, item, writtenPosition } = entry;
    const stepNumber = idx + 1;

    switch (kind) {
      case "from":
        return {
          stepNumber,
          writtenPosition,
          kind,
          badge: "FROM",
          title: "Load source table",
          clause: item.clause,
          meaning: item.meaning,
          primaryTable,
        };
      case "join": {
        const joinType = extractJoinType(item.clause);
        const joinTable = parseTableName(
          item.clause,
          /^(?:LEFT|RIGHT|FULL|INNER|CROSS)?\s*(?:OUTER\s+)?JOIN\s+/i,
        );
        return {
          stepNumber,
          writtenPosition,
          kind,
          badge: `${joinType} JOIN`,
          title: "Combine matching rows",
          clause: item.clause,
          meaning: item.meaning,
          primaryTable,
          joinTable,
          joinType,
        };
      }
      case "where":
        return {
          stepNumber,
          writtenPosition,
          kind,
          badge: "WHERE",
          title: "Filter individual rows",
          clause: item.clause,
          meaning: item.meaning,
          primaryTable,
        };
      case "groupby":
        return {
          stepNumber,
          writtenPosition,
          kind,
          badge: "GROUP BY",
          title: "Bucket rows by key",
          clause: item.clause,
          meaning: item.meaning,
          primaryTable,
        };
      case "having":
        return {
          stepNumber,
          writtenPosition,
          kind,
          badge: "HAVING",
          title: "Filter grouped buckets",
          clause: item.clause,
          meaning: item.meaning,
        };
      case "select":
        return {
          stepNumber,
          writtenPosition,
          kind,
          badge: hasAggregate ? "SELECT + AGG" : "SELECT",
          title: hasAggregate
            ? "Compute aggregates & project"
            : "Project output columns",
          clause: item.clause,
          meaning: item.meaning,
          columns: extractSelectColumns(item.clause),
          hasAggregate,
        };
      case "orderby": {
        const sortDirection = item.clause.toUpperCase().includes("DESC")
          ? "DESC"
          : "ASC";
        return {
          stepNumber,
          writtenPosition,
          kind,
          badge: `ORDER ${sortDirection}`,
          title: "Sort result rows",
          clause: item.clause,
          meaning: item.meaning,
          sortDirection,
        };
      }
      case "limit": {
        const limitValue = item.clause.replace(/^LIMIT\s+/i, "").trim();
        return {
          stepNumber,
          writtenPosition,
          kind,
          badge: `LIMIT ${limitValue}`,
          title: "Cap output rows",
          clause: item.clause,
          meaning: item.meaning,
          limitValue,
        };
      }
    }
  });
}
