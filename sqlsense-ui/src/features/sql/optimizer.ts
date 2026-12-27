import {
  extractIdentifierName,
  getLimitValues,
  inspectSqlFeatures,
  unwrapSelectAst,
} from "./astUtils";

function formatIndexTarget(
  tableOrAlias: string,
  col: string,
  aliasToSource: Map<string, string>,
  virtualTables: Set<string>,
  defaultTable?: string,
): string | null {
  if (!col || col === "*") return null;
  if (tableOrAlias) {
    const key = tableOrAlias.toLowerCase();
    if (virtualTables.has(key)) return null;
    const realTable = aliasToSource.get(key) || tableOrAlias;
    return `'${realTable}.${col}'`;
  }
  if (defaultTable && !virtualTables.has(defaultTable.toLowerCase())) {
    const realDefault = aliasToSource.get(defaultTable.toLowerCase()) || defaultTable;
    return `'${realDefault}.${col}'`;
  }
  return `'${col}'`;
}

function collectWhereBaseColumns(
  expr: any,
  virtualTables: Set<string>,
  computedAliases: Set<string>,
  aliasToSource: Map<string, string>,
  baseCols: string[],
  computedRefs: string[],
  depth = 0,
) {
  if (!expr || typeof expr !== "object" || depth > 32) return;
  if (unwrapSelectAst(expr)) return;
  const nextDepth = depth + 1;

  if (expr.type === "column_ref") {
    const table = extractIdentifierName(expr.table);
    const col = extractIdentifierName(expr.column);
    if (!col || col === "*") return;

    if (
      (table && virtualTables.has(table.toLowerCase())) ||
      computedAliases.has(col.toLowerCase())
    ) {
      computedRefs.push(table ? `${table}.${col}` : col);
    } else {
      const resolvedTable = table
        ? aliasToSource.get(table.toLowerCase()) || table
        : "";
      baseCols.push(resolvedTable ? `${resolvedTable}.${col}` : col);
    }
    return;
  }

  if (expr.left) {
    collectWhereBaseColumns(expr.left, virtualTables, computedAliases, aliasToSource, baseCols, computedRefs, nextDepth);
  }
  if (expr.right) {
    collectWhereBaseColumns(expr.right, virtualTables, computedAliases, aliasToSource, baseCols, computedRefs, nextDepth);
  }
  if (expr.expr) {
    collectWhereBaseColumns(expr.expr, virtualTables, computedAliases, aliasToSource, baseCols, computedRefs, nextDepth);
  }
  if (expr.cond) {
    collectWhereBaseColumns(expr.cond, virtualTables, computedAliases, aliasToSource, baseCols, computedRefs, nextDepth);
  }
  if (expr.result) {
    collectWhereBaseColumns(expr.result, virtualTables, computedAliases, aliasToSource, baseCols, computedRefs, nextDepth);
  }
  if (Array.isArray(expr.args)) {
    for (const arg of expr.args) {
      collectWhereBaseColumns(arg, virtualTables, computedAliases, aliasToSource, baseCols, computedRefs, nextDepth);
    }
  } else if (expr.args) {
    collectWhereBaseColumns(expr.args, virtualTables, computedAliases, aliasToSource, baseCols, computedRefs, nextDepth);
  }
  if (Array.isArray(expr.value)) {
    for (const item of expr.value) {
      collectWhereBaseColumns(item, virtualTables, computedAliases, aliasToSource, baseCols, computedRefs, nextDepth);
    }
  }
}

export function getOptimizationTips(ast: any): string[] {
  const tips: string[] = [];
  const features = inspectSqlFeatures(ast);

  const aliasToSource = new Map<string, string>();
  const virtualTables = new Set<string>([
    ...features.cteNames,
    ...features.derivedTableAliases,
  ]);

  if (Array.isArray(ast.from)) {
    for (const item of ast.from) {
      const tbl = extractIdentifierName(item.table);
      const alias = extractIdentifierName(item.as);
      const isVirtual =
        Boolean(unwrapSelectAst(item.expr)) ||
        (tbl && features.cteNames.has(tbl.toLowerCase()));
      if (isVirtual && alias) {
        virtualTables.add(alias.toLowerCase());
      } else if (tbl && alias) {
        aliasToSource.set(alias.toLowerCase(), tbl);
      }
    }
  }

  // 1. SELECT *
  let hasSelectAll = false;
  if (ast.columns === "*") {
    hasSelectAll = true;
  } else if (Array.isArray(ast.columns)) {
    for (const col of ast.columns) {
      const colName = extractIdentifierName(col.expr?.column);
      if (col.expr?.type === "column_ref" && colName === "*") {
        hasSelectAll = true;
        break;
      }
    }
  }
  if (hasSelectAll) {
    tips.push(
      "Avoid using 'SELECT *'. Specify explicit column names to reduce network payload and enable covering indexes.",
    );
  }

  // 2. CTE-aware guidance
  if (features.hasCte) {
    tips.push(
      "CTEs materialize or inline intermediate result sets before the outer query runs; push selective base-table WHERE filters inside the CTE when possible.",
    );
  }

  // 3. JOIN guidance (including USING and comma joins, resolving table aliases)
  if (Array.isArray(ast.from)) {
    const mainTable = extractIdentifierName(ast.from[0]?.table) || "primary table";
    let warnedCommaJoin = false;

    for (let i = 1; i < ast.from.length; i++) {
      const fromItem = ast.from[i];
      const joinTable = extractIdentifierName(fromItem.table);

      if (!fromItem.join) {
        if (!warnedCommaJoin) {
          warnedCommaJoin = true;
          tips.push(
            "Prefer explicit INNER JOIN ... ON syntax instead of comma-separated FROM tables so join conditions are clear and accidental Cartesian products are avoided.",
          );
        }
        continue;
      }

      if (String(fromItem.join).toUpperCase().includes("LEFT")) {
        tips.push(
          `Verify if ${fromItem.join} on '${joinTable || "subquery"}' is required. If matching records are guaranteed to exist, an INNER JOIN is often faster.`,
        );
      }

      if (
        fromItem.on?.type === "binary_expr" &&
        fromItem.on.operator === "=" &&
        fromItem.on.left?.type === "column_ref" &&
        fromItem.on.right?.type === "column_ref"
      ) {
        const leftTbl = extractIdentifierName(fromItem.on.left.table);
        const leftCol = extractIdentifierName(fromItem.on.left.column);
        const rightTbl = extractIdentifierName(fromItem.on.right.table);
        const rightCol = extractIdentifierName(fromItem.on.right.column);

        const realTargets = [
          formatIndexTarget(leftTbl, leftCol, aliasToSource, virtualTables, mainTable),
          formatIndexTarget(rightTbl, rightCol, aliasToSource, virtualTables, joinTable),
        ].filter((t): t is string => Boolean(t));

        if (realTargets.length > 0) {
          tips.push(
            `Ensure indexes exist on ${[...new Set(realTargets)].join(" and ")} to speed up JOIN lookups.`,
          );
        }
      } else if (Array.isArray(fromItem.using) && fromItem.using.length > 0) {
        const usingCols = fromItem.using
          .map((u: any) => extractIdentifierName(u))
          .filter(Boolean);
        const realTargets: string[] = [];
        for (const col of usingCols) {
          const leftTarget = formatIndexTarget(
            mainTable,
            col,
            aliasToSource,
            virtualTables,
          );
          const rightTarget = formatIndexTarget(
            joinTable,
            col,
            aliasToSource,
            virtualTables,
          );
          if (leftTarget) realTargets.push(leftTarget);
          if (rightTarget) realTargets.push(rightTarget);
        }
        if (realTargets.length > 0) {
          tips.push(
            `Ensure indexes exist on ${[...new Set(realTargets)].join(" and ")} to speed up JOIN USING lookups.`,
          );
        }
      }
    }
  }

  // 4. WHERE filters (separate real base-table columns from computed CTE/window columns)
  if (ast.where) {
    const baseCols: string[] = [];
    const computedRefs: string[] = [];
    collectWhereBaseColumns(
      ast.where,
      virtualTables,
      features.computedAliases,
      aliasToSource,
      baseCols,
      computedRefs,
    );

    if (baseCols.length > 0) {
      const uniqueCols = [...new Set(baseCols)];
      tips.push(
        `Consider adding indexes on base-table columns used in WHERE filters: ${uniqueCols.map(c => `'${c}'`).join(", ")}.`,
      );
    }
    if (computedRefs.length > 0) {
      const uniqueComp = [...new Set(computedRefs)];
      tips.push(
        `Filtering on computed or CTE columns (${uniqueComp.map(c => `'${c}'`).join(", ")}) happens after the CTE/window calculation and cannot use a direct table index.`,
      );
    }
  }

  // 5. Window function guidance
  if (features.hasWindowFunction) {
    const sortCols = features.windowFunctions.flatMap(w => [
      ...w.partitionCols,
      ...w.orderCols,
    ]);
    const uniqueSortCols = [...new Set(sortCols)].filter(
      c => !features.computedAliases.has(c.toLowerCase()),
    );
    if (uniqueSortCols.length > 0) {
      tips.push(
        `Window functions sort or partition rows without collapsing them; an index covering (${uniqueSortCols.map(c => `'${c}'`).join(", ")}) can avoid an in-memory sort.`,
      );
    } else {
      tips.push(
        "Window functions require sorting or partitioning across rows; keep input sets small by filtering rows before the window step.",
      );
    }
  }

  // 6. Subqueries
  if (features.hasSubquery) {
    tips.push(
      "Review subqueries in WHERE or FROM clauses; ensure lookup columns inside the subquery are indexed, or consider a JOIN/EXISTS rewrite if cardinality is large.",
    );
  }

  // 7. DISTINCT
  if (features.hasDistinct) {
    tips.push(
      "DISTINCT adds a sort or hash deduplication step; confirm duplicates aren't caused by an under-constrained JOIN.",
    );
  }

  // 8. LIMIT
  if (getLimitValues(ast).length === 0) {
    tips.push(
      "Consider adding a LIMIT clause if you only need a subset of rows, reducing memory and network transfer.",
    );
  }

  // 9. HAVING
  if (ast.having) {
    tips.push(
      "Ensure HAVING only filters aggregated values (e.g. COUNT, SUM); move plain row conditions to WHERE so they filter earlier.",
    );
  }

  if (tips.length === 0) {
    tips.push(
      "Inspect the database execution plan (EXPLAIN ANALYZE) to verify index usage and scan cost.",
    );
  }

  return tips;
}
