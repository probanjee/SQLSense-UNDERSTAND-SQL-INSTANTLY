import { AnalysisResult, ClauseBreakdown } from "./types";

export type PipelineStageKind =
  | "cte"
  | "from"
  | "join"
  | "where"
  | "groupby"
  | "having"
  | "select"
  | "distinct"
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
  joinType?: "INNER" | "LEFT" | "RIGHT" | "FULL" | "CROSS" | "COMMA";
  columns?: string[];
  sortDirection?: "ASC" | "DESC";
  limitValue?: string;
  hasAggregate?: boolean;
  hasWindow?: boolean;
}

interface TaggedClause {
  writtenPosition: number;
  kind: PipelineStageKind;
  item: ClauseBreakdown;
}

function classifyClause(clause: string): PipelineStageKind {
  const upper = clause.trim().toUpperCase();
  if (upper.startsWith("WITH ")) return "cte";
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
  cte: 0,
  from: 1,
  join: 2,
  where: 3,
  groupby: 4,
  having: 5,
  select: 6,
  distinct: 7,
  orderby: 8,
  limit: 9,
};

function parseTableName(clause: string, prefixPattern: RegExp): string | undefined {
  const stripped = clause.replace(prefixPattern, "").trim();
  if (stripped.startsWith("(")) {
    const aliasMatch = stripped.match(/\)\s+(?:AS\s+)?([a-zA-Z_][\w$]*)/i);
    return aliasMatch?.[1] || "subquery";
  }
  const token = stripped.split(/\s+/)[0];
  return token || undefined;
}

function extractJoinType(
  clause: string,
): "INNER" | "LEFT" | "RIGHT" | "FULL" | "CROSS" | "COMMA" {
  const upper = clause.toUpperCase();
  if (upper.startsWith("COMMA")) return "COMMA";
  if (upper.startsWith("LEFT")) return "LEFT";
  if (upper.startsWith("RIGHT")) return "RIGHT";
  if (upper.startsWith("FULL")) return "FULL";
  if (upper.startsWith("CROSS")) return "CROSS";
  return "INNER";
}

function extractSelectColumns(clause: string): string[] {
  const raw = clause.replace(/^SELECT\s+(?:DISTINCT\s+)?/i, "").trim();
  if (!raw) return ["*"];
  const cols: string[] = [];
  let current = "";
  let depth = 0;
  for (const ch of raw) {
    if (ch === "(") depth += 1;
    else if (ch === ")" && depth > 0) depth -= 1;
    if (ch === "," && depth === 0) {
      if (current.trim()) cols.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  if (current.trim()) cols.push(current.trim());
  return cols.slice(0, 5);
}

/**
 * Converts parsed SQL clause breakdowns into ordered visual execution stages.
 */
export function buildVisualPipeline(analysis: AnalysisResult | null): VisualStage[] {
  if (!analysis?.success || !analysis.breakdown || analysis.breakdown.length === 0) {
    return [];
  }

  const flowUpper = (analysis.flowSteps ?? []).map(step => step.toUpperCase());
  const hasAggregate = flowUpper.some(step => step.includes("AGGREGATE"));
  const hasWindow = flowUpper.some(step => step.includes("WINDOW"));

  const tagged: TaggedClause[] = [];
  analysis.breakdown.forEach((item, idx) => {
    const writtenPosition = idx + 1;
    const kind = classifyClause(item.clause);
    tagged.push({ writtenPosition, kind, item });
    if (
      kind === "select" &&
      item.clause.trim().toUpperCase().startsWith("SELECT DISTINCT ")
    ) {
      tagged.push({
        writtenPosition,
        kind: "distinct",
        item: {
          clause: "DISTINCT",
          meaning:
            "Removes duplicate rows from the projected output so each combination appears once.",
        },
      });
    }
  });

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
      case "cte": {
        const cteMatch = item.clause.match(
          /^WITH\s+(?:RECURSIVE\s+)?([a-zA-Z_][\w$]*)/i,
        );
        const cteName = cteMatch?.[1];
        return {
          stepNumber,
          writtenPosition,
          kind,
          badge: cteName ? `WITH ${cteName}` : "WITH CTE",
          title: "Prepare temporary CTE result",
          clause: item.clause,
          meaning: item.meaning,
          primaryTable: cteName,
        };
      }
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
          /^(?:COMMA|LEFT|RIGHT|FULL|INNER|CROSS)?\s*(?:OUTER\s+)?JOIN\s+/i,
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
      case "select": {
        const badge =
          hasAggregate && hasWindow
            ? "SELECT + AGG + WIN"
            : hasWindow
              ? "SELECT + WINDOW"
              : hasAggregate
                ? "SELECT + AGG"
                : "SELECT";
        const title =
          hasAggregate && hasWindow
            ? "Compute aggregates, windows & project"
            : hasWindow
              ? "Evaluate window functions & project"
              : hasAggregate
                ? "Compute aggregates & project"
                : "Project output columns";
        return {
          stepNumber,
          writtenPosition,
          kind,
          badge,
          title,
          clause: item.clause,
          meaning: item.meaning,
          columns: extractSelectColumns(item.clause),
          hasAggregate,
          hasWindow,
        };
      }
      case "distinct":
        return {
          stepNumber,
          writtenPosition,
          kind,
          badge: "DISTINCT",
          title: "Remove duplicate rows",
          clause: item.clause,
          meaning: item.meaning,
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
