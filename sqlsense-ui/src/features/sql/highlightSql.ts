export type SqlTokenType =
  | "keyword"
  | "function"
  | "string"
  | "number"
  | "comment"
  | "identifier"
  | "operator"
  | "whitespace";

export interface SqlToken {
  type: SqlTokenType;
  text: string;
}

const SQL_KEYWORDS = new Set([
  "SELECT",
  "DISTINCT",
  "FROM",
  "WHERE",
  "JOIN",
  "INNER",
  "LEFT",
  "RIGHT",
  "FULL",
  "CROSS",
  "OUTER",
  "NATURAL",
  "ON",
  "USING",
  "GROUP",
  "BY",
  "HAVING",
  "ORDER",
  "ASC",
  "DESC",
  "NULLS",
  "FIRST",
  "LAST",
  "LIMIT",
  "OFFSET",
  "FETCH",
  "NEXT",
  "ROWS",
  "ONLY",
  "AS",
  "AND",
  "OR",
  "NOT",
  "IN",
  "IS",
  "NULL",
  "TRUE",
  "FALSE",
  "BETWEEN",
  "LIKE",
  "ILIKE",
  "EXISTS",
  "CASE",
  "WHEN",
  "THEN",
  "ELSE",
  "END",
  "UNION",
  "ALL",
  "INTERSECT",
  "EXCEPT",
  "WITH",
  "RECURSIVE",
  "OVER",
  "PARTITION",
  "FILTER",
  "CAST",
]);

const SQL_FUNCTIONS = new Set([
  "COUNT",
  "SUM",
  "AVG",
  "MIN",
  "MAX",
  "COALESCE",
  "NULLIF",
  "IFNULL",
  "ROW_NUMBER",
  "RANK",
  "DENSE_RANK",
  "NTILE",
  "LAG",
  "LEAD",
  "FIRST_VALUE",
  "LAST_VALUE",
  "LOWER",
  "UPPER",
  "TRIM",
  "LTRIM",
  "RTRIM",
  "LENGTH",
  "CHAR_LENGTH",
  "SUBSTRING",
  "SUBSTR",
  "CONCAT",
  "REPLACE",
  "ROUND",
  "FLOOR",
  "CEIL",
  "ABS",
  "NOW",
  "CURRENT_DATE",
  "CURRENT_TIMESTAMP",
  "DATE_TRUNC",
  "EXTRACT",
]);

/** Authentic VS Code Dark+ token colors. */
export const VSCODE_DARK_TOKEN_COLORS: Record<SqlTokenType, string> = {
  keyword: "#569cd6",
  function: "#dcdcaa",
  string: "#ce9178",
  number: "#b5cea8",
  comment: "#6a9955",
  identifier: "#9cdcfe",
  operator: "#d4d4d4",
  whitespace: "#d4d4d4",
};

/**
 * Losslessly tokenizes SQL input for VS Code Dark+ syntax highlighting.
 * Concatenating all returned token texts always reproduces the exact original input.
 */
export function tokenizeSql(input: string): SqlToken[] {
  const tokens: SqlToken[] = [];
  let i = 0;

  while (i < input.length) {
    const ch = input[i];

    // Whitespace
    if (/\s/.test(ch)) {
      let end = i + 1;
      while (end < input.length && /\s/.test(input[end])) {
        end++;
      }
      tokens.push({ type: "whitespace", text: input.slice(i, end) });
      i = end;
      continue;
    }

    // Line comment (-- ...)
    if (ch === "-" && input[i + 1] === "-") {
      let end = i + 2;
      while (end < input.length && input[end] !== "\n") {
        end++;
      }
      tokens.push({ type: "comment", text: input.slice(i, end) });
      i = end;
      continue;
    }

    // Block comment (/* ... */)
    if (ch === "/" && input[i + 1] === "*") {
      const closeIndex = input.indexOf("*/", i + 2);
      const end = closeIndex === -1 ? input.length : closeIndex + 2;
      tokens.push({ type: "comment", text: input.slice(i, end) });
      i = end;
      continue;
    }

    // Single or double-quoted string / quoted identifier
    if (ch === "'" || ch === '"') {
      const quote = ch;
      let end = i + 1;
      while (end < input.length) {
        if (input[end] === quote) {
          if (input[end + 1] === quote) {
            end += 2;
            continue;
          }
          end++;
          break;
        }
        if (input[end] === "\\" && end + 1 < input.length) {
          end += 2;
          continue;
        }
        end++;
      }
      tokens.push({ type: "string", text: input.slice(i, end) });
      i = end;
      continue;
    }

    // Numbers
    if (/[0-9]/.test(ch)) {
      let end = i + 1;
      while (end < input.length && /[0-9.]/.test(input[end])) {
        end++;
      }
      tokens.push({ type: "number", text: input.slice(i, end) });
      i = end;
      continue;
    }

    // Words: keywords, SQL functions, or identifiers
    if (/[A-Za-z_]/.test(ch)) {
      let end = i + 1;
      while (end < input.length && /[A-Za-z0-9_$]/.test(input[end])) {
        end++;
      }
      const word = input.slice(i, end);
      const upper = word.toUpperCase();

      // Look ahead for '(' to detect function calls cleanly
      let lookahead = end;
      while (lookahead < input.length && /[ \t]/.test(input[lookahead])) {
        lookahead++;
      }

      if (SQL_KEYWORDS.has(upper)) {
        tokens.push({ type: "keyword", text: word });
      } else if (SQL_FUNCTIONS.has(upper) || input[lookahead] === "(") {
        tokens.push({ type: "function", text: word });
      } else {
        tokens.push({ type: "identifier", text: word });
      }
      i = end;
      continue;
    }

    // Operators & punctuation
    let end = i + 1;
    if (
      (ch === "<" && (input[end] === ">" || input[end] === "=")) ||
      (ch === ">" && input[end] === "=") ||
      (ch === "!" && input[end] === "=")
    ) {
      end++;
    }
    tokens.push({ type: "operator", text: input.slice(i, end) });
    i = end;
  }

  return tokens;
}
