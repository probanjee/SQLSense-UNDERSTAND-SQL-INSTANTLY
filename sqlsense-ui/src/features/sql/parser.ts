import pkg from "node-sql-parser";

const { Parser } = pkg;

export function parseSql(query: string): any {
  const parser = new Parser();
  const cleanQuery = query.trim().replace(/;+$/, "");

  let ast: any;
  try {
    ast = parser.astify(cleanQuery);
  } catch {
    try {
      // Fall back to PostgreSQL dialect for reserved aliases like "rank" or PG syntax.
      ast = parser.astify(cleanQuery, { database: "PostgresQL" });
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
