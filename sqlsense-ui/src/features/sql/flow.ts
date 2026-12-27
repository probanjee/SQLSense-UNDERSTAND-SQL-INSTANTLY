import {
  extractIdentifierName,
  getLimitInfo,
  inspectSqlFeatures,
  unwrapSelectAst,
} from "./astUtils";

export function getQueryFlow(ast: any): string[] {
  const steps: string[] = [];
  const features = inspectSqlFeatures(ast);

  // 0. CTEs
  for (const cte of features.ctes) {
    steps.push(`WITH ${cte.name} (CTE)`);
  }

  // 1. Primary Table / Subquery (FROM)
  if (Array.isArray(ast.from) && ast.from[0]) {
    const first = ast.from[0];
    const subAst = unwrapSelectAst(first.expr);
    const alias = extractIdentifierName(first.as);
    if (subAst) {
      steps.push(`FROM SUBQUERY${alias ? ` (${alias})` : ""}`);
    } else {
      const mainTable = extractIdentifierName(first.table) || "primary table";
      steps.push(`FROM ${mainTable}${alias ? ` (${alias})` : ""}`);
    }
  } else {
    steps.push("FROM table");
  }

  // 2. JOINs (including comma joins)
  if (Array.isArray(ast.from)) {
    for (let i = 1; i < ast.from.length; i++) {
      const joinItem = ast.from[i];
      const subAst = unwrapSelectAst(joinItem.expr);
      const tbl = subAst ? "SUBQUERY" : extractIdentifierName(joinItem.table);
      const alias = extractIdentifierName(joinItem.as);
      const joinLabel = joinItem.join || "COMMA JOIN";
      steps.push(`${joinLabel} ${tbl}${alias ? ` (${alias})` : ""}`);
    }
  }

  // 3. WHERE Clause
  if (ast.where) {
    steps.push("FILTER ROWS (WHERE)");
  }

  // 4. GROUP BY Clause
  if (features.hasGroupBy) {
    steps.push("GROUP ROWS (GROUP BY)");
  }

  // 5. HAVING Clause
  if (features.hasHaving) {
    steps.push("FILTER GROUPS (HAVING)");
  }

  // 6. Aggregates / Window Functions / Projection
  if (features.hasAggregate) {
    steps.push("COMPUTE AGGREGATES");
  }
  if (features.hasWindowFunction) {
    steps.push("COMPUTE WINDOW FUNCTIONS");
  }

  // 7. DISTINCT
  if (features.hasDistinct) {
    steps.push("DEDUPLICATE (DISTINCT)");
  }

  // 8. ORDER BY Clause
  if (Array.isArray(ast.orderby) && ast.orderby.length > 0) {
    steps.push("SORT RESULTS (ORDER BY)");
  }

  // 9. LIMIT Clause
  const limitInfo = getLimitInfo(ast);
  if (limitInfo) {
    steps.push(
      limitInfo.offset
        ? `LIMIT ${limitInfo.count} / OFFSET ${limitInfo.offset}`
        : "LIMIT RESULT SET",
    );
  }

  // 10. Final Output
  steps.push("RETURN RESULT SET");

  const flow: string[] = [];
  for (let i = 0; i < steps.length; i++) {
    flow.push(steps[i]);
    if (i < steps.length - 1) {
      flow.push("↓");
    }
  }

  return flow;
}
