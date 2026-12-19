import { inspectSqlFeatures } from "./astUtils";
import { ComplexityLevel } from "./types";

export interface ComplexityResult {
  level: ComplexityLevel;
  reason: string;
}

export function determineComplexity(ast: any): ComplexityResult {
  const features = inspectSqlFeatures(ast);

  const hasJoin = features.joinCount > 0;
  const advancedParts: string[] = [];

  if (features.hasCte) {
    advancedParts.push("common table expressions (CTEs)");
  }
  if (features.hasWindowFunction) {
    advancedParts.push("window functions");
  }
  if (features.hasSubquery) {
    advancedParts.push("subqueries");
  }
  if (features.hasUnionOrSetOp) {
    advancedParts.push(`${features.setOpType || "UNION"} set operations`);
  }
  if (features.joinCount > 1) {
    advancedParts.push(`multiple (${features.joinCount}) JOINs`);
  }

  if (advancedParts.length > 0) {
    return {
      level: "ADVANCED",
      reason: `This query is Advanced because it contains ${advancedParts.join(", ")}.`,
    };
  }

  const intermediateParts: string[] = [];
  if (hasJoin) intermediateParts.push("a table JOIN");
  if (features.hasGroupBy) intermediateParts.push("grouping (GROUP BY)");
  if (features.hasHaving) intermediateParts.push("having clause filtering (HAVING)");
  if (features.hasAggregate) intermediateParts.push("aggregation functions");

  if (intermediateParts.length > 0) {
    return {
      level: "INTERMEDIATE",
      reason: `This query is Intermediate because it involves ${intermediateParts.join(", ")}.`,
    };
  }

  if (features.hasDistinct) {
    return {
      level: "SIMPLE",
      reason:
        "This query is Simple with DISTINCT deduplication, performing a single-table selection without joins, subqueries, or aggregation.",
    };
  }

  return {
    level: "SIMPLE",
    reason:
      "This query is Simple because it performs a basic selection with optional filters or ordering, without joins, CTEs, subqueries, or aggregation.",
  };
}
