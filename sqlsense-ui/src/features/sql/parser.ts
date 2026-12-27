import { Parser as MysqlParser } from "node-sql-parser/build/mysql";
import { Parser as PostgresqlParser } from "node-sql-parser/build/postgresql";

const mysqlParser = new MysqlParser();
const postgresqlParser = new PostgresqlParser();
const MAX_PAREN_NESTING = 32;

function exceedsMaxNesting(query: string): boolean {
  let depth = 0;
  let i = 0;

  while (i < query.length) {
    const ch = query[i];
    if (ch === "-" && query[i + 1] === "-") {
      const nl = query.indexOf("\n", i + 2);
      if (nl === -1) break;
      i = nl + 1;
      continue;
    }
    if (ch === "/" && query[i + 1] === "*") {
      const close = query.indexOf("*/", i + 2);
      if (close === -1) break;
      i = close + 2;
      continue;
    }
    if (ch === "'" || ch === '"') {
      const quote = ch;
      i += 1;
      while (i < query.length) {
        if (query[i] === "\\" && i + 1 < query.length) {
          i += 2;
          continue;
        }
        if (query[i] === quote) {
          if (query[i + 1] === quote) {
            i += 2;
            continue;
          }
          i += 1;
          break;
        }
        i += 1;
      }
      continue;
    }
    if (ch === "(") {
      depth += 1;
      if (depth > MAX_PAREN_NESTING) return true;
    } else if (ch === ")" && depth > 0) {
      depth -= 1;
    }
    i += 1;
  }

  return false;
}

export function parseSql(query: string): any {
  const cleanQuery = query.trim().replace(/;+$/, "");
  if (exceedsMaxNesting(cleanQuery)) {
    throw new Error(
      `Nesting Limit Exceeded: SQL query nesting exceeds ${MAX_PAREN_NESTING} levels.`,
    );
  }

  let ast: any;
  try {
    ast = mysqlParser.astify(cleanQuery);
  } catch {
    try {
      // Fall back to PostgreSQL dialect for reserved aliases like "rank" or PG syntax.
      ast = postgresqlParser.astify(cleanQuery);
    } catch {
      throw new Error(
        "Syntax Error: The query could not be parsed. Check the SQL syntax and try again.",
      );
    }
  }

  if (Array.isArray(ast)) {
    if (ast.length > 1) {
      throw new Error(
        "Multiple Queries: Please analyze one SELECT query at a time.",
      );
    }
    ast = ast[0];
  }

  if (!ast) {
    throw new Error("Invalid Query: Unable to parse SQL query structure.");
  }

  if (ast.type !== "select") {
    throw new Error("Unsupported Query Type: Only SELECT queries are supported.");
  }

  return ast;
}
