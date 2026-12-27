import {
  extractIdentifierName,
  getLimitInfo,
  hasDistinctClause,
  inspectSqlFeatures,
  unwrapSelectAst,
} from "@/features/sql/astUtils";
import { parseSql } from "@/features/sql/parser";
import { PracticeQuestion, PracticeValidationResult } from "./types";

function collectAllTableNames(
  ast: any,
  cteNames: Set<string>,
  out = new Set<string>(),
  visited = new WeakSet<object>(),
) {
  if (!ast || typeof ast !== "object" || visited.has(ast)) return out;
  visited.add(ast);

  if (Array.isArray(ast.with)) {
    for (const cte of ast.with) {
      const cteAst = unwrapSelectAst(cte.stmt);
      if (cteAst) collectAllTableNames(cteAst, cteNames, out, visited);
    }
  }

  if (Array.isArray(ast.from)) {
    for (const item of ast.from) {
      const derived = unwrapSelectAst(item.expr);
      if (derived) {
        collectAllTableNames(derived, cteNames, out, visited);
      } else {
        const tbl = extractIdentifierName(item.table).toLowerCase();
        if (tbl && !cteNames.has(tbl)) {
          out.add(tbl);
        }
      }
    }
  }

  const features = inspectSqlFeatures(ast);
  for (const sub of features.subqueries) {
    collectAllTableNames(sub.ast, cteNames, out, visited);
  }

  return out;
}

function collectAggregateNames(ast: any, out = new Set<string>()): Set<string> {
  if (!ast || typeof ast !== "object") return out;
  if (ast.type === "aggr_func" && !ast.over) {
    const fn = extractIdentifierName(ast.name).toUpperCase();
    if (fn) out.add(fn);
  }
  for (const val of Object.values(ast)) {
    if (Array.isArray(val)) {
      val.forEach(item => collectAggregateNames(item, out));
    } else if (val && typeof val === "object") {
      collectAggregateNames(val, out);
    }
  }
  return out;
}

function collectOuterJoins(ast: any): string[] {
  if (!Array.isArray(ast?.from)) return [];
  const joins: string[] = [];
  for (let i = 1; i < ast.from.length; i++) {
    const j = ast.from[i]?.join;
    if (j) joins.push(String(j).toUpperCase());
    else joins.push("COMMA JOIN");
  }
  return joins;
}

/**
 * Validates a learner's SQL solution against the problem's reference AST structure
 * safely client-side (no live database execution).
 */
export function validatePracticeSolution(
  userSql: string,
  question: PracticeQuestion,
): PracticeValidationResult {
  const trimmed = userSql.trim();
  if (!trimmed) {
    return {
      passed: false,
      message: "Write a SELECT query before checking your solution.",
      checks: [{ label: "Valid SELECT syntax", passed: false }],
    };
  }

  let userAst: any;
  try {
    userAst = parseSql(trimmed);
  } catch (err: unknown) {
    return {
      passed: false,
      message: err instanceof Error ? err.message : "Syntax error in SQL.",
      checks: [{ label: "Valid SELECT syntax", passed: false }],
    };
  }

  const solAst = parseSql(question.solutionSql);
  const userFeatures = inspectSqlFeatures(userAst);
  const solFeatures = inspectSqlFeatures(solAst);

  const checks: Array<{ label: string; passed: boolean }> = [
    { label: "Valid SELECT syntax", passed: true },
  ];

  // 1. Base table usage
  const solTables = collectAllTableNames(solAst, solFeatures.cteNames);
  const userTables = collectAllTableNames(userAst, userFeatures.cteNames);
  const tablesMatch = [...solTables].every(t => userTables.has(t));
  checks.push({
    label: `Uses required table(s): ${[...solTables].join(", ")}`,
    passed: tablesMatch,
  });

  // 2. Output projection discipline (prevent SELECT * when explicit columns are requested)
  const solSelectsStar =
    solAst.columns === "*" ||
    (Array.isArray(solAst.columns) &&
      solAst.columns.some(
        (c: any) =>
          c.expr?.type === "column_ref" &&
          extractIdentifierName(c.expr.column) === "*",
      ));
  const userSelectsStar =
    userAst.columns === "*" ||
    (Array.isArray(userAst.columns) &&
      userAst.columns.some(
        (c: any) =>
          c.expr?.type === "column_ref" &&
          extractIdentifierName(c.expr.column) === "*",
      ));
  if (!solSelectsStar) {
    checks.push({
      label: "Selects specific columns rather than SELECT *",
      passed: !userSelectsStar,
    });
  }

  // 3. DISTINCT
  if (solFeatures.hasDistinct) {
    checks.push({
      label: "Uses DISTINCT deduplication",
      passed: userFeatures.hasDistinct,
    });
  }

  // 4. WHERE filtering
  if (solAst.where) {
    const hasFilter = Boolean(
      userAst.where ||
        userFeatures.subqueries.some(s => Boolean(s.ast?.where)) ||
        userFeatures.ctes.some(c => Boolean(c.ast?.where)),
    );
    checks.push({
      label: "Includes row filtering (WHERE)",
      passed: hasFilter,
    });
  }

  // 5. JOIN structure
  const solJoins = collectOuterJoins(solAst);
  const userJoins = collectOuterJoins(userAst);
  if (solJoins.length > 0) {
    const joinsCountOk =
      userFeatures.joinCount >= solJoins.length ||
      userFeatures.ctes.length > 0;
    const needsLeft = solJoins.some(j => j.includes("LEFT"));
    const hasLeft = userJoins.some(j => j.includes("LEFT"));
    checks.push({
      label: needsLeft
        ? "Uses LEFT JOIN to preserve unmatched rows"
        : "Combines tables with JOIN",
      passed: needsLeft ? hasLeft && joinsCountOk : joinsCountOk,
    });
  }

  // 6. GROUP BY / HAVING / Aggregates
  if (solFeatures.hasGroupBy) {
    checks.push({
      label: "Groups rows with GROUP BY",
      passed:
        userFeatures.hasGroupBy ||
        userFeatures.ctes.some(c => Boolean(c.ast?.groupby?.columns?.length)),
    });
  }
  if (solFeatures.hasHaving) {
    checks.push({
      label: "Filters grouped results with HAVING",
      passed:
        userFeatures.hasHaving ||
        userFeatures.ctes.some(c => Boolean(c.ast?.having)),
    });
  }

  const solAggs = collectAggregateNames(solAst);
  if (solAggs.size > 0) {
    const userAggs = collectAggregateNames(userAst);
    const aggsMatch = [...solAggs].every(fn => userAggs.has(fn));
    checks.push({
      label: `Computes aggregate (${[...solAggs].join(", ")})`,
      passed: aggsMatch,
    });
  }

  // 7. CTEs, Subqueries, Window Functions, Set Ops
  if (solFeatures.hasCte) {
    checks.push({
      label: "Uses a WITH Common Table Expression (CTE)",
      passed: userFeatures.hasCte,
    });
  }
  if (solFeatures.hasWindowFunction) {
    const solWins = new Set(solFeatures.windowFunctions.map(w => w.name));
    const userWins = new Set(userFeatures.windowFunctions.map(w => w.name));
    const winOk =
      userFeatures.hasWindowFunction &&
      [...solWins].every(fn => userWins.has(fn));
    checks.push({
      label: `Uses window function (${[...solWins].join(", ")})`,
      passed: winOk,
    });
  }
  if (solFeatures.hasSubquery && !solFeatures.hasCte) {
    checks.push({
      label: "Uses a nested subquery or CTE",
      passed: userFeatures.hasSubquery || userFeatures.hasCte,
    });
  }
  if (solFeatures.hasUnionOrSetOp) {
    checks.push({
      label: `Combines queries with ${solFeatures.setOpType || "UNION"}`,
      passed: userFeatures.hasUnionOrSetOp,
    });
  }

  // 8. ORDER BY & LIMIT
  if (Array.isArray(solAst.orderby) && solAst.orderby.length > 0) {
    const hasOrder =
      Array.isArray(userAst.orderby) && userAst.orderby.length > 0;
    const solDesc = solAst.orderby.some(
      (o: any) => String(o.type || "").toUpperCase() === "DESC",
    );
    const userDesc =
      hasOrder &&
      userAst.orderby.some(
        (o: any) => String(o.type || "").toUpperCase() === "DESC",
      );
    checks.push({
      label: solDesc ? "Sorts results with ORDER BY ... DESC" : "Sorts output with ORDER BY",
      passed: solDesc ? hasOrder && userDesc : hasOrder,
    });
  }

  const solLimit = getLimitInfo(solAst);
  if (solLimit) {
    const userLimit = getLimitInfo(userAst);
    checks.push({
      label: `Limits rows (${solLimit.sql})`,
      passed:
        Boolean(userLimit) &&
        userLimit!.count === solLimit.count &&
        (solLimit.offset ? userLimit!.offset === solLimit.offset : true),
    });
  }

  const failedChecks = checks.filter(c => !c.passed);
  if (failedChecks.length === 0) {
    return {
      passed: true,
      message: "Solution verified! All structural clauses, tables, and logic match.",
      checks,
    };
  }

  return {
    passed: false,
    message: `Almost there — missing or differing: ${failedChecks[0].label}.`,
    checks,
  };
}
