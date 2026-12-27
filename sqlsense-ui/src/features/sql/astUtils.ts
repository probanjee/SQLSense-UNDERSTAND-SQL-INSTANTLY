export interface CteInfo {
  name: string;
  recursive: boolean;
  ast: any;
  tables: string[];
  computedAliases: string[];
}

export interface SubqueryInfo {
  location: "FROM" | "WHERE" | "HAVING" | "SELECT";
  alias?: string;
  ast: any;
}

export interface WindowFunctionInfo {
  name: string;
  alias?: string;
  overSql: string;
  partitionCols: string[];
  orderCols: string[];
}

export interface SqlFeatures {
  ctes: CteInfo[];
  hasCte: boolean;
  hasRecursiveCte: boolean;
  cteNames: Set<string>;
  derivedTableAliases: Set<string>;
  computedAliases: Set<string>;
  cteComputedColumns: Set<string>;
  subqueries: SubqueryInfo[];
  hasSubquery: boolean;
  windowFunctions: WindowFunctionInfo[];
  hasWindowFunction: boolean;
  hasDistinct: boolean;
  hasUnionOrSetOp: boolean;
  setOpType?: string;
  joinCount: number;
  hasGroupBy: boolean;
  hasHaving: boolean;
  hasAggregate: boolean;
  warnings: string[];
}

/** Extracts an identifier name across MySQL string and Postgres AST node formats. */
export function extractIdentifierName(node: any): string {
  if (!node) return "";
  if (typeof node === "string") return node;
  if (typeof node === "number") return String(node);
  if (node.expr) return extractIdentifierName(node.expr);
  if (typeof node.value === "string" || typeof node.value === "number") {
    return String(node.value);
  }
  return "";
}

/** Returns true if a SELECT AST specifies DISTINCT. */
export function hasDistinctClause(ast: any): boolean {
  if (!ast?.distinct) return false;
  if (typeof ast.distinct === "string") {
    return ast.distinct.toUpperCase() === "DISTINCT";
  }
  return String(ast.distinct.type || "").toUpperCase() === "DISTINCT";
}

export interface LimitInfo {
  count: string;
  offset?: string;
  sql: string;
  meaning: string;
}

/** Returns formatted LIMIT value(s) only when a LIMIT clause is actually present. */
export function getLimitValues(ast: any): string[] {
  if (!ast?.limit || !Array.isArray(ast.limit.value) || ast.limit.value.length === 0) {
    return [];
  }
  return ast.limit.value
    .map((item: any) => (item?.value !== undefined ? String(item.value) : exprToSql(item)))
    .filter(Boolean);
}

/** Parses LIMIT + optional OFFSET across both standard/PostgreSQL and MySQL comma forms. */
export function getLimitInfo(ast: any): LimitInfo | null {
  const values = getLimitValues(ast);
  if (values.length === 0) return null;

  const separator = String(ast?.limit?.seperator || "").trim().toLowerCase();
  if (values.length === 1) {
    const count = values[0];
    return {
      count,
      sql: `LIMIT ${count}`,
      meaning: `Restricts the maximum number of returned rows to ${count}.`,
    };
  }

  if (separator === ",") {
    const [offset, count] = values;
    return {
      count,
      offset,
      sql: `LIMIT ${offset}, ${count}`,
      meaning: `Skips the first ${offset} rows and restricts the output to at most ${count} rows.`,
    };
  }

  const [count, offset] = values;
  return {
    count,
    offset,
    sql: `LIMIT ${count} OFFSET ${offset}`,
    meaning: `Skips the first ${offset} rows and restricts the output to at most ${count} rows.`,
  };
}

/** Formats JOIN ON or JOIN USING clauses cleanly across MySQL and PostgreSQL ASTs. */
export function formatJoinCondition(joinItem: any): {
  sql: string;
  text: string;
  kind: "on" | "using" | "none";
} {
  if (joinItem?.on) {
    const onSql = exprToSql(joinItem.on);
    if (onSql) {
      return { sql: `ON ${onSql}`, text: `matching rows where ${onSql}`, kind: "on" };
    }
  }
  if (Array.isArray(joinItem?.using) && joinItem.using.length > 0) {
    const cols = joinItem.using
      .map((item: any) => extractIdentifierName(item))
      .filter(Boolean);
    if (cols.length > 0) {
      const colList = cols.join(", ");
      return {
        sql: `USING (${colList})`,
        text: `matching shared column(s) (${colList})`,
        kind: "using",
      };
    }
  }
  return { sql: "", text: "", kind: "none" };
}

/** Extracts the inner SELECT AST from direct or wrapper subquery nodes. */
export function unwrapSelectAst(node: any): any | null {
  if (!node || typeof node !== "object") return null;
  if (node.type === "select") return node;
  if (node.ast && node.ast.type === "select") return node.ast;
  return null;
}

/** Returns a formatted table.column or column name from a column_ref node. */
export function getColumnRefName(expr: any): string {
  if (!expr) return "";
  const colName = extractIdentifierName(expr.column);
  if (!colName) return "";
  const tableName = extractIdentifierName(expr.table);
  return tableName ? `${tableName}.${colName}` : colName;
}

/** Extracts the function name from aggr_func, function, or window_func AST nodes. */
export function formatFunctionName(expr: any): string {
  if (!expr) return "";
  if (typeof expr.name === "string") return expr.name.toUpperCase();
  if (Array.isArray(expr.name?.name)) {
    return expr.name.name
      .map((part: any) => extractIdentifierName(part))
      .filter(Boolean)
      .join(".")
      .toUpperCase();
  }
  return extractIdentifierName(expr.name).toUpperCase();
}

function getWindowSpec(over: any): any | null {
  if (!over) return null;
  return (
    over.as_window_specification?.window_specification ||
    over.window_specification ||
    over
  );
}

/** Formats an OVER (...) window specification into SQL. */
export function formatWindowOver(over: any): string {
  const spec = getWindowSpec(over);
  if (!spec) return "";

  const windowName = extractIdentifierName(spec.name);
  if (windowName) {
    return `OVER ${windowName}`;
  }

  const parts: string[] = [];
  if (Array.isArray(spec.partitionby) && spec.partitionby.length > 0) {
    const partCols = spec.partitionby
      .map((item: any) => exprToSql(item.expr || item))
      .filter(Boolean);
    if (partCols.length > 0) {
      parts.push(`PARTITION BY ${partCols.join(", ")}`);
    }
  }
  if (Array.isArray(spec.orderby) && spec.orderby.length > 0) {
    const orderCols = spec.orderby
      .map((item: any) => {
        const colSql = exprToSql(item.expr || item);
        const dir = item.type ? ` ${item.type}` : "";
        return `${colSql}${dir}`;
      })
      .filter(Boolean);
    if (orderCols.length > 0) {
      parts.push(`ORDER BY ${orderCols.join(", ")}`);
    }
  }

  return `OVER (${parts.join(" ")})`;
}

const MAX_AST_DEPTH = 32;

/** Rebuilds readable SQL from an AST expression node without dropping literals or NULLs. */
export function exprToSql(expr: any, depth = 0): string {
  if (!expr || depth > MAX_AST_DEPTH) return "";

  const nextDepth = depth + 1;
  let rendered = "";

  switch (expr.type) {
    case "column_ref":
      rendered = getColumnRefName(expr);
      break;
    case "star":
      rendered = "*";
      break;
    case "number":
      rendered = String(expr.value);
      break;
    case "single_quote_string":
    case "string":
      rendered = `'${expr.value}'`;
      break;
    case "double_quote_string":
      rendered = `"${expr.value}"`;
      break;
    case "null":
      rendered = "NULL";
      break;
    case "bool":
      rendered = expr.value ? "TRUE" : "FALSE";
      break;
    case "default":
      rendered = String(expr.value ?? "");
      break;
    case "expr":
      rendered = exprToSql(expr.expr, nextDepth);
      break;
    case "expr_list":
      rendered = Array.isArray(expr.value)
        ? expr.value.map((item: any) => exprToSql(item, nextDepth)).filter(Boolean).join(", ")
        : "";
      break;
    case "unary_expr": {
      const inner = exprToSql(expr.expr, nextDepth);
      const op = String(expr.operator || "").trim();
      rendered = op === "-" || op === "+" ? `${op}${inner}` : `${op} ${inner}`.trim();
      break;
    }
    case "binary_expr": {
      const op = String(expr.operator || "").toUpperCase();
      const leftSql = exprToSql(expr.left, nextDepth);
      if (op === "BETWEEN" && expr.right?.type === "expr_list" && Array.isArray(expr.right.value)) {
        const [low, high] = expr.right.value;
        rendered = `${leftSql} BETWEEN ${exprToSql(low, nextDepth)} AND ${exprToSql(high, nextDepth)}`;
      } else if (
        (op === "IN" || op === "NOT IN") &&
        expr.right?.type === "expr_list"
      ) {
        const items = Array.isArray(expr.right.value) ? expr.right.value : [];
        if (items.length === 1 && unwrapSelectAst(items[0])) {
          rendered = `${leftSql} ${op} ${exprToSql(items[0], nextDepth)}`;
        } else {
          rendered = `${leftSql} ${op} (${exprToSql(expr.right, nextDepth)})`;
        }
      } else {
        rendered = `${leftSql} ${expr.operator} ${exprToSql(expr.right, nextDepth)}`.trim();
      }
      break;
    }
    case "aggr_func": {
      const fn = formatFunctionName(expr);
      const argsSql = expr.args ? exprToSql(expr.args.expr || expr.args, nextDepth) : "*";
      const distinctPrefix = expr.args?.distinct ? "DISTINCT " : "";
      const overSql = expr.over ? ` ${formatWindowOver(expr.over)}` : "";
      rendered = `${fn}(${distinctPrefix}${argsSql})${overSql}`;
      break;
    }
    case "function":
    case "window_func": {
      const fn = formatFunctionName(expr);
      if (fn === "EXISTS" && Array.isArray(expr.args?.value) && expr.args.value[0]) {
        rendered = `EXISTS ${exprToSql(expr.args.value[0], nextDepth)}`;
        break;
      }
      const argsSql = Array.isArray(expr.args?.value)
        ? expr.args.value.map((item: any) => exprToSql(item, nextDepth)).filter(Boolean).join(", ")
        : expr.args?.expr
          ? exprToSql(expr.args.expr, nextDepth)
          : expr.args
            ? exprToSql(expr.args, nextDepth)
            : "";
      const overSql = expr.over ? ` ${formatWindowOver(expr.over)}` : "";
      rendered = `${fn}(${argsSql})${overSql}`;
      break;
    }
    case "case": {
      const baseExpr = expr.expr ? ` ${exprToSql(expr.expr, nextDepth)}` : "";
      const branches = Array.isArray(expr.args)
        ? expr.args
            .map((branch: any) => {
              if (branch.type === "when") {
                return `WHEN ${exprToSql(branch.cond, nextDepth)} THEN ${exprToSql(branch.result, nextDepth)}`;
              }
              if (branch.type === "else") {
                return `ELSE ${exprToSql(branch.result, nextDepth)}`;
              }
              return "";
            })
            .filter(Boolean)
            .join(" ")
        : "";
      rendered = `CASE${baseExpr} ${branches} END`;
      break;
    }
    case "cast": {
      const inner = exprToSql(expr.expr, nextDepth);
      const target = Array.isArray(expr.target)
        ? expr.target.map((t: any) => t.dataType).filter(Boolean).join("")
        : expr.target?.dataType || "";
      rendered = target ? `CAST(${inner} AS ${target})` : `CAST(${inner})`;
      break;
    }
    default: {
      const subAst = unwrapSelectAst(expr);
      if (subAst) {
        rendered = `(${selectAstToSql(subAst, nextDepth)})`;
      } else if (expr.value !== undefined && expr.value !== null) {
        rendered = String(expr.value);
      }
    }
  }

  if (expr.parentheses && rendered && !rendered.startsWith("(")) {
    return `(${rendered})`;
  }
  return rendered;
}

/** Formats a SELECT AST (including subqueries and CTE bodies) into compact readable SQL. */
export function selectAstToSql(ast: any, depth = 0): string {
  if (!ast || ast.type !== "select" || depth > MAX_AST_DEPTH) return "";

  const nextDepth = depth + 1;
  const parts: string[] = [];

  const distinctStr = hasDistinctClause(ast) ? "DISTINCT " : "";
  if (ast.columns === "*") {
    parts.push(`SELECT ${distinctStr}*`);
  } else if (Array.isArray(ast.columns)) {
    const cols = ast.columns
      .map((col: any) => {
        const exprSql = exprToSql(col.expr, nextDepth);
        const alias = col.as ? ` AS ${extractIdentifierName(col.as)}` : "";
        return `${exprSql}${alias}`;
      })
      .filter(Boolean);
    parts.push(`SELECT ${distinctStr}${cols.join(", ")}`);
  }

  if (Array.isArray(ast.from) && ast.from.length > 0) {
    const fromSegments: string[] = [];
    for (let idx = 0; idx < ast.from.length; idx++) {
      const item = ast.from[idx];
      const subAst = unwrapSelectAst(item.expr);
      const target = subAst
        ? `(${selectAstToSql(subAst, nextDepth)})`
        : extractIdentifierName(item.table);
      const alias = item.as ? ` ${extractIdentifierName(item.as)}` : "";
      if (idx === 0) {
        fromSegments.push(`${target}${alias}`);
      } else if (!item.join) {
        fromSegments.push(`, ${target}${alias}`);
      } else {
        const cond = formatJoinCondition(item);
        const condSql = cond.sql ? ` ${cond.sql}` : "";
        fromSegments.push(` ${item.join} ${target}${alias}${condSql}`);
      }
    }
    const renderedFrom = fromSegments.join("").trim();
    if (renderedFrom) {
      parts.push(`FROM ${renderedFrom}`);
    }
  }

  if (ast.where) {
    parts.push(`WHERE ${exprToSql(ast.where, nextDepth)}`);
  }

  if (ast.groupby?.columns?.length) {
    const groupCols = ast.groupby.columns
      .map((c: any) => exprToSql(c, nextDepth))
      .filter(Boolean);
    if (groupCols.length > 0) {
      parts.push(`GROUP BY ${groupCols.join(", ")}`);
    }
  }

  if (ast.having) {
    parts.push(`HAVING ${exprToSql(ast.having, nextDepth)}`);
  }

  if (Array.isArray(ast.orderby) && ast.orderby.length > 0) {
    const orderCols = ast.orderby
      .map((o: any) => `${exprToSql(o.expr, nextDepth)} ${o.type || "ASC"}`)
      .filter(Boolean);
    if (orderCols.length > 0) {
      parts.push(`ORDER BY ${orderCols.join(", ")}`);
    }
  }

  const limitInfo = getLimitInfo(ast);
  if (limitInfo) {
    parts.push(limitInfo.sql);
  }

  return parts.join(" ");
}

function collectBaseTables(
  ast: any,
  out: string[],
  visited = new WeakSet<object>(),
  depth = 0,
) {
  if (!ast || typeof ast !== "object" || visited.has(ast) || depth > MAX_AST_DEPTH) {
    return;
  }
  visited.add(ast);
  if (Array.isArray(ast.from)) {
    for (const item of ast.from) {
      const subAst = unwrapSelectAst(item.expr);
      if (subAst) {
        collectBaseTables(subAst, out, visited, depth + 1);
      } else {
        const tbl = extractIdentifierName(item.table);
        if (tbl) out.push(tbl);
      }
    }
  }
}

function inspectNestedSelect(
  ast: any,
  subqueries: SubqueryInfo[],
  windowFunctions: WindowFunctionInfo[],
  hasAggregateRef: { value: boolean },
  visited: WeakSet<object>,
  depth = 0,
) {
  if (!ast || typeof ast !== "object" || visited.has(ast) || depth > MAX_AST_DEPTH) {
    return;
  }
  visited.add(ast);
  const nextDepth = depth + 1;

  if (Array.isArray(ast.from)) {
    for (const item of ast.from) {
      const derived = unwrapSelectAst(item.expr);
      if (derived) {
        subqueries.push({
          location: "FROM",
          alias: extractIdentifierName(item.as) || undefined,
          ast: derived,
        });
        inspectNestedSelect(derived, subqueries, windowFunctions, hasAggregateRef, visited, nextDepth);
      }
      if (item.on) {
        walkExpr(item.on, "WHERE", undefined, subqueries, windowFunctions, hasAggregateRef, visited, nextDepth);
      }
    }
  }

  if (Array.isArray(ast.columns)) {
    for (const col of ast.columns) {
      const alias = extractIdentifierName(col.as) || undefined;
      walkExpr(col.expr, "SELECT", alias, subqueries, windowFunctions, hasAggregateRef, visited, nextDepth);
    }
  }

  if (ast.where) {
    walkExpr(ast.where, "WHERE", undefined, subqueries, windowFunctions, hasAggregateRef, visited, nextDepth);
  }
  if (ast.having) {
    walkExpr(ast.having, "HAVING", undefined, subqueries, windowFunctions, hasAggregateRef, visited, nextDepth);
  }
  if (Array.isArray(ast.orderby)) {
    for (const orderItem of ast.orderby) {
      walkExpr(orderItem.expr, "SELECT", undefined, subqueries, windowFunctions, hasAggregateRef, visited, nextDepth);
    }
  }
}

function walkExpr(
  expr: any,
  location: SubqueryInfo["location"],
  alias: string | undefined,
  subqueries: SubqueryInfo[],
  windows: WindowFunctionInfo[],
  hasAggregateRef: { value: boolean },
  visited: WeakSet<object>,
  depth = 0,
) {
  if (!expr || typeof expr !== "object" || depth > MAX_AST_DEPTH) return;
  const nextDepth = depth + 1;

  const subAst = unwrapSelectAst(expr);
  if (subAst) {
    subqueries.push({ location, alias, ast: subAst });
    inspectNestedSelect(subAst, subqueries, windows, hasAggregateRef, visited, nextDepth);
    return;
  }

  if (expr.over || expr.type === "window_func") {
    const spec = getWindowSpec(expr.over);
    const partitionCols = Array.isArray(spec?.partitionby)
      ? spec.partitionby.map((item: any) => exprToSql(item.expr || item)).filter(Boolean)
      : [];
    const orderCols = Array.isArray(spec?.orderby)
      ? spec.orderby
          .map((item: any) => exprToSql(item.expr || item))
          .filter(Boolean)
      : [];
    windows.push({
      name: formatFunctionName(expr),
      alias,
      overSql: formatWindowOver(expr.over),
      partitionCols,
      orderCols,
    });
  } else if (expr.type === "aggr_func") {
    hasAggregateRef.value = true;
  }

  if (expr.left) walkExpr(expr.left, location, undefined, subqueries, windows, hasAggregateRef, visited, nextDepth);
  if (expr.right) walkExpr(expr.right, location, undefined, subqueries, windows, hasAggregateRef, visited, nextDepth);
  if (expr.expr) walkExpr(expr.expr, location, undefined, subqueries, windows, hasAggregateRef, visited, nextDepth);
  if (expr.cond) walkExpr(expr.cond, location, undefined, subqueries, windows, hasAggregateRef, visited, nextDepth);
  if (expr.result) walkExpr(expr.result, location, undefined, subqueries, windows, hasAggregateRef, visited, nextDepth);

  if (Array.isArray(expr.args)) {
    for (const arg of expr.args) {
      walkExpr(arg, location, undefined, subqueries, windows, hasAggregateRef, visited, nextDepth);
    }
  } else if (expr.args) {
    walkExpr(expr.args, location, undefined, subqueries, windows, hasAggregateRef, visited, nextDepth);
  }

  if (Array.isArray(expr.value)) {
    for (const item of expr.value) {
      walkExpr(item, location, undefined, subqueries, windows, hasAggregateRef, visited, nextDepth);
    }
  }
}

/** Extracts structural features (CTEs, subqueries, windows, DISTINCT, unions) across the AST. */
export function inspectSqlFeatures(ast: any): SqlFeatures {
  const ctes: CteInfo[] = [];
  const cteNames = new Set<string>();
  const derivedTableAliases = new Set<string>();
  const computedAliases = new Set<string>();
  const cteComputedColumns = new Set<string>();
  const subqueries: SubqueryInfo[] = [];
  const windowFunctions: WindowFunctionInfo[] = [];
  const hasAggregateRef = { value: false };
  const visited = new WeakSet<object>();
  const warnings: string[] = [];

  let hasRecursiveCte = false;
  if (Array.isArray(ast?.with)) {
    for (const cte of ast.with) {
      const name = extractIdentifierName(cte.name);
      const cteAst = unwrapSelectAst(cte.stmt);
      const recursive = Boolean(cte.recursive);
      if (recursive) hasRecursiveCte = true;
      const tables: string[] = [];
      const cteAliases: string[] = [];
      if (cteAst) {
        collectBaseTables(cteAst, tables);
        if (Array.isArray(cteAst.columns)) {
          for (const col of cteAst.columns) {
            const alias = extractIdentifierName(col.as);
            if (alias) {
              cteAliases.push(alias);
              cteComputedColumns.add(alias.toLowerCase());
              computedAliases.add(alias.toLowerCase());
            }
          }
        }
        inspectNestedSelect(
          cteAst,
          subqueries,
          windowFunctions,
          hasAggregateRef,
          visited,
        );
      }
      if (name) {
        cteNames.add(name.toLowerCase());
        ctes.push({
          name,
          recursive,
          ast: cteAst,
          tables,
          computedAliases: cteAliases,
        });
      }
    }
  }

  let joinCount = 0;
  if (Array.isArray(ast?.from)) {
    for (let idx = 0; idx < ast.from.length; idx++) {
      const fromItem = ast.from[idx];
      if (fromItem.join || idx > 0) {
        joinCount++;
      }
      if (fromItem.on) {
        walkExpr(
          fromItem.on,
          "WHERE",
          undefined,
          subqueries,
          windowFunctions,
          hasAggregateRef,
          visited,
        );
      }
      const subAst = unwrapSelectAst(fromItem.expr);
      if (subAst) {
        const alias = extractIdentifierName(fromItem.as) || undefined;
        if (alias) derivedTableAliases.add(alias.toLowerCase());
        subqueries.push({ location: "FROM", alias, ast: subAst });
        if (Array.isArray(subAst.columns)) {
          for (const col of subAst.columns) {
            const colAlias = extractIdentifierName(col.as);
            if (colAlias) {
              cteComputedColumns.add(colAlias.toLowerCase());
              computedAliases.add(colAlias.toLowerCase());
            }
          }
        }
        inspectNestedSelect(
          subAst,
          subqueries,
          windowFunctions,
          hasAggregateRef,
          visited,
        );
      }
    }
  }

  if (Array.isArray(ast?.columns)) {
    for (const col of ast.columns) {
      const alias = extractIdentifierName(col.as) || undefined;
      if (alias && col.expr?.type !== "column_ref") {
        computedAliases.add(alias.toLowerCase());
      }
      walkExpr(
        col.expr,
        "SELECT",
        alias,
        subqueries,
        windowFunctions,
        hasAggregateRef,
        visited,
      );
    }
  }

  if (ast?.where) {
    walkExpr(
      ast.where,
      "WHERE",
      undefined,
      subqueries,
      windowFunctions,
      hasAggregateRef,
      visited,
    );
  }
  if (ast?.having) {
    walkExpr(
      ast.having,
      "HAVING",
      undefined,
      subqueries,
      windowFunctions,
      hasAggregateRef,
      visited,
    );
  }
  if (Array.isArray(ast?.orderby)) {
    for (const orderItem of ast.orderby) {
      walkExpr(
        orderItem.expr,
        "SELECT",
        undefined,
        subqueries,
        windowFunctions,
        hasAggregateRef,
        visited,
      );
    }
  }

  const hasGroupBy = Boolean(ast?.groupby?.columns?.length);
  const hasHaving = Boolean(ast?.having);
  const hasDistinct = hasDistinctClause(ast);
  const hasUnionOrSetOp = Boolean(ast?._next);
  const setOpType = ast?.set_op ? String(ast.set_op).toUpperCase() : undefined;

  if (hasUnionOrSetOp) {
    warnings.push(
      `This query uses ${setOpType || "UNION / set operations"}. Only the first SELECT branch is broken down clause by clause.`,
    );
  }
  if (hasRecursiveCte) {
    warnings.push(
      "This query uses a recursive CTE (WITH RECURSIVE). Iterative termination behavior is not evaluated automatically.",
    );
  }

  return {
    ctes,
    hasCte: ctes.length > 0,
    hasRecursiveCte,
    cteNames,
    derivedTableAliases,
    computedAliases,
    cteComputedColumns,
    subqueries,
    hasSubquery: subqueries.length > 0,
    windowFunctions,
    hasWindowFunction: windowFunctions.length > 0,
    hasDistinct,
    hasUnionOrSetOp,
    setOpType,
    joinCount,
    hasGroupBy,
    hasHaving,
    hasAggregate: hasAggregateRef.value,
    warnings,
  };
}
