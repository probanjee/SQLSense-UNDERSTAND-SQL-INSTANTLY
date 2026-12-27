import {
  exprToSql,
  extractIdentifierName,
  formatFunctionName,
  formatJoinCondition,
  formatWindowOver,
  getColumnRefName,
  getLimitInfo,
  hasDistinctClause,
  inspectSqlFeatures,
  selectAstToSql,
  unwrapSelectAst,
} from "./astUtils";
import { ClauseBreakdown } from "./types";

function summarizeSubquery(subAst: any, depth = 0): string {
  if (!subAst) return "a nested query";
  const fromItems = Array.isArray(subAst.from) ? subAst.from : [];
  const primaryParts: string[] = [];
  const joinParts: string[] = [];

  for (let i = 0; i < fromItems.length; i++) {
    const item = fromItems[i];
    const nested = unwrapSelectAst(item.expr);
    const label = nested
      ? depth < 2
        ? `(${summarizeSubquery(nested, depth + 1)})`
        : "a nested subquery"
      : `'${extractIdentifierName(item.table) || "table"}'`;
    if (i === 0) {
      primaryParts.push(label);
    } else if (!item.join) {
      joinParts.push(`comma-joined with ${label}`);
    } else {
      const cond = formatJoinCondition(item);
      joinParts.push(
        `${String(item.join).toUpperCase()} ${label}${cond.sql ? ` (${cond.sql})` : ""}`,
      );
    }
  }

  const tablePart = primaryParts.length > 0 ? primaryParts.join(", ") : "subquery tables";
  const joinPart = joinParts.length > 0 ? ` combined via ${joinParts.join(", ")}` : "";
  const wherePart = subAst.where ? ` (filtering where ${exprToSql(subAst.where)})` : "";
  const groupPart = subAst.groupby?.columns?.length ? " with grouping" : "";
  const hasWin =
    Array.isArray(subAst.columns) &&
    subAst.columns.some((c: any) => Boolean(c.expr?.over || c.expr?.type === "window_func"));
  const winPart = hasWin ? " and window functions" : "";
  return `reading from ${tablePart}${joinPart}${wherePart}${groupPart}${winPart}`;
}

export function generateExplanationAndBreakdown(ast: any): {
  explanation: string;
  breakdown: ClauseBreakdown[];
} {
  const breakdown: ClauseBreakdown[] = [];
  const narrativeParts: string[] = [];
  const features = inspectSqlFeatures(ast);

  // 0. WITH / CTE clauses
  if (features.hasCte) {
    for (const cte of features.ctes) {
      const cteSql = cte.ast ? selectAstToSql(cte.ast) : "SELECT ...";
      const prefix = cte.recursive ? "WITH RECURSIVE" : "WITH";
      breakdown.push({
        clause: `${prefix} ${cte.name} AS (${cteSql})`,
        meaning: `Defines temporary result set '${cte.name}' by ${summarizeSubquery(cte.ast)}.`,
      });
      narrativeParts.push(
        `First, the '${cte.name}' CTE builds an intermediate result set by ${summarizeSubquery(cte.ast)}.`,
      );
    }
  }

  // 1. FROM clause
  if (Array.isArray(ast.from) && ast.from[0]) {
    const mainItem = ast.from[0];
    const subAst = unwrapSelectAst(mainItem.expr);
    const aliasName = extractIdentifierName(mainItem.as);
    const alias = aliasName ? ` ${aliasName}` : "";
    const aliasText = aliasName ? ` (aliased as '${aliasName}')` : "";

    if (subAst) {
      const subSql = selectAstToSql(subAst);
      breakdown.push({
        clause: `FROM (${subSql})${alias}`,
        meaning: `Queries an inline subquery${aliasText} by ${summarizeSubquery(subAst)}.`,
      });
      narrativeParts.push(
        `This query reads from an inline subquery${aliasText} ${summarizeSubquery(subAst)}.`,
      );
    } else {
      const mainTable = extractIdentifierName(mainItem.table);
      const isCteRef = features.cteNames.has(mainTable.toLowerCase());
      breakdown.push({
        clause: `FROM ${mainTable}${alias}`,
        meaning: isCteRef
          ? `Reads rows from the '${mainTable}' CTE${aliasText}.`
          : `Specifies the primary source table '${mainTable}'${aliasText} to query from.`,
      });
      narrativeParts.push(
        isCteRef
          ? `This query retrieves records from the '${mainTable}' CTE${aliasText}.`
          : `This query retrieves records from the '${mainTable}' table${aliasText}.`,
      );
    }
  }

  // 2. JOIN clauses (explicit JOINs and comma-separated FROM tables)
  if (Array.isArray(ast.from)) {
    for (let i = 1; i < ast.from.length; i++) {
      const joinItem = ast.from[i];
      const subAst = unwrapSelectAst(joinItem.expr);
      const joinTable = subAst
        ? `(${selectAstToSql(subAst)})`
        : extractIdentifierName(joinItem.table);
      const aliasName = extractIdentifierName(joinItem.as);
      const alias = aliasName ? ` ${aliasName}` : "";
      const aliasText = aliasName ? ` (aliased as '${aliasName}')` : "";
      const isCteRef = !subAst && features.cteNames.has(joinTable.toLowerCase());
      const sourceKind = isCteRef ? "CTE" : subAst ? "inline subquery" : "table";

      if (!joinItem.join) {
        breakdown.push({
          clause: `COMMA JOIN ${joinTable}${alias}`,
          meaning: `Combines rows from ${sourceKind} '${joinTable}'${aliasText} via a comma-separated FROM join.`,
        });
        narrativeParts.push(
          `It also combines rows from the '${joinTable}' ${isCteRef ? "CTE" : subAst ? "subquery" : "table"}${aliasText} via a comma join.`,
        );
        continue;
      }

      const cond = formatJoinCondition(joinItem);
      const condText = cond.sql ? ` ${cond.sql}` : "";
      const joinType = String(joinItem.join).toUpperCase();

      breakdown.push({
        clause: `${joinItem.join} ${joinTable}${alias}${condText}`,
        meaning: `Performs a ${joinType} with ${sourceKind} '${joinTable}'${aliasText}${cond.text ? ` ${cond.text}` : ""}.`,
      });

      narrativeParts.push(
        `It joins the '${joinTable}' ${isCteRef ? "CTE" : subAst ? "subquery" : "table"}${aliasText} using a ${joinType}${cond.sql ? ` (${cond.sql})` : ""}.`,
      );
    }
  }

  // 3. WHERE clause
  if (ast.where) {
    const condText = exprToSql(ast.where);
    const whereSubqueries = features.subqueries.filter(s => s.location === "WHERE");
    const subSummary =
      whereSubqueries.length > 0
        ? ` Subquery evaluation: ${whereSubqueries.map(s => summarizeSubquery(s.ast)).join("; ")}.`
        : "";

    breakdown.push({
      clause: `WHERE ${condText}`,
      meaning: `Filters the rows, keeping only those that satisfy the condition: ${condText}.${subSummary}`,
    });
    narrativeParts.push(
      `It filters the records to keep only those where ${condText}.${subSummary}`,
    );
  }

  // 4. GROUP BY clause
  if (ast.groupby?.columns?.length) {
    const cols = ast.groupby.columns
      .map((c: any) => exprToSql(c))
      .filter(Boolean)
      .join(", ");
    breakdown.push({
      clause: `GROUP BY ${cols}`,
      meaning: `Groups the resulting rows by: ${cols} to perform aggregations on each group.`,
    });
    narrativeParts.push(
      `The rows are then grouped by ${cols} to perform aggregate calculations.`,
    );
  }

  // 5. HAVING clause
  if (ast.having) {
    const condText = exprToSql(ast.having);
    breakdown.push({
      clause: `HAVING ${condText}`,
      meaning: `Filters the grouped results, retaining only groups that satisfy: ${condText}.`,
    });
    narrativeParts.push(
      `It applies a post-aggregation filter to keep only groups where ${condText}.`,
    );
  }

  // 6. SELECT clause (ordered before FROM in breakdown, matching written SQL order)
  if (ast.columns) {
    const selectCols: string[] = [];
    const selectMeanings: string[] = [];
    const isDistinct = hasDistinctClause(ast);

    if (Array.isArray(ast.columns)) {
      for (const col of ast.columns) {
        const colStr = exprToSql(col.expr);
        const colAliasName = extractIdentifierName(col.as);
        const colAlias = colAliasName ? ` AS ${colAliasName}` : "";
        selectCols.push(`${colStr}${colAlias}`);

        const aliasText = colAliasName ? ` (renamed to '${colAliasName}')` : "";
        if (col.expr?.over || col.expr?.type === "window_func") {
          const fn = formatFunctionName(col.expr);
          const overText = formatWindowOver(col.expr.over);
          selectMeanings.push(
            `computes window function ${fn} (${overText}) across rows without collapsing them${aliasText}`,
          );
        } else if (col.expr?.type === "aggr_func") {
          const fn = formatFunctionName(col.expr);
          const distinctPrefix = col.expr.args?.distinct ? "DISTINCT " : "";
          const arg = col.expr.args
            ? exprToSql(col.expr.args.expr || col.expr.args)
            : "*";
          selectMeanings.push(`computes the ${fn} of ${distinctPrefix}${arg}${aliasText}`);
        } else if (
          col.expr?.type === "column_ref" &&
          getColumnRefName(col.expr).endsWith("*")
        ) {
          selectMeanings.push("retrieves all columns");
        } else if (unwrapSelectAst(col.expr)) {
          selectMeanings.push(
            `evaluates scalar subquery ${colStr}${aliasText}`,
          );
        } else {
          selectMeanings.push(`retrieves the column '${colStr}'${aliasText}`);
        }
      }
    } else if (ast.columns === "*") {
      selectCols.push("*");
      selectMeanings.push("retrieves all columns");
    }

    const distinctKeyword = isDistinct ? "DISTINCT " : "";
    const distinctMeaning = isDistinct
      ? " Duplicate output rows are removed via DISTINCT."
      : "";
    const clauseText = `SELECT ${distinctKeyword}${selectCols.join(", ")}`;

    const selectBreakdownItem: ClauseBreakdown = {
      clause: clauseText,
      meaning: `Selects the output columns: ${selectMeanings.join(" and ")}.${distinctMeaning}`,
    };

    // Place SELECT right after any WITH CTE clauses so breakdown matches written SQL order.
    const insertIndex = features.ctes.length;
    breakdown.splice(insertIndex, 0, selectBreakdownItem);

    narrativeParts.push(
      `Finally, it selects and returns: ${selectMeanings.join(", ")}.${distinctMeaning}`,
    );
  }

  // 7. ORDER BY clause
  if (Array.isArray(ast.orderby) && ast.orderby.length > 0) {
    const orderItems = ast.orderby.map((o: any) => {
      const colStr = exprToSql(o.expr);
      const dir = o.type || "ASC";
      return `${colStr} ${dir}`;
    });
    breakdown.push({
      clause: `ORDER BY ${orderItems.join(", ")}`,
      meaning: `Sorts the final result set by: ${orderItems.join(", ")}.`,
    });
    narrativeParts.push(`The final output is sorted by ${orderItems.join(", ")}.`);
  }

  // 8. LIMIT clause
  const limitInfo = getLimitInfo(ast);
  if (limitInfo) {
    breakdown.push({
      clause: limitInfo.sql,
      meaning: limitInfo.meaning,
    });
    narrativeParts.push(
      limitInfo.offset
        ? `It skips the first ${limitInfo.offset} rows and caps the result set to a maximum of ${limitInfo.count} records.`
        : `It limits the result set to a maximum of ${limitInfo.count} records.`,
    );
  }

  if (features.hasUnionOrSetOp) {
    const opLabel = features.setOpType || "UNION";
    narrativeParts.push(
      `Note: This query combines results using ${opLabel}; only the first SELECT branch is detailed above.`,
    );
  }

  const explanation = narrativeParts.join(" ");
  return { explanation, breakdown };
}
