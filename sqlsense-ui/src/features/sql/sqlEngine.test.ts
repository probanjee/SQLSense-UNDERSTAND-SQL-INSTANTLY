import { describe, it, expect } from "vitest";
import { analyzeSql } from "./analyzeSql";
import { ALL_SQL_EXAMPLES } from "./examples";
import { buildVisualPipeline } from "./visualPipeline";

describe("SQLSense Explanation Engine", () => {
  it("should analyze a simple SELECT query", () => {
    const query = "SELECT * FROM users;";
    const result = analyzeSql(query);
    expect(result.success).toBe(true);
    expect(result.complexity).toBe("SIMPLE");
    expect(result.explanation).toContain("retrieves all columns");
  });

  it("should analyze a SELECT with WHERE query", () => {
    const query = "SELECT name, email FROM users WHERE age > 18;";
    const result = analyzeSql(query);
    expect(result.success).toBe(true);
    expect(result.complexity).toBe("SIMPLE");
    expect(result.explanation).toContain("filters the records to keep only those where age > 18");
    expect(result.breakdown?.some(b => b.clause.startsWith("WHERE"))).toBe(true);
  });

  it("should analyze a JOIN query", () => {
    const query = "SELECT u.name, o.id FROM users u INNER JOIN orders o ON u.id = o.user_id;";
    const result = analyzeSql(query);
    expect(result.success).toBe(true);
    expect(result.complexity).toBe("INTERMEDIATE");
    expect(result.explanation).toContain("joins the 'orders' table (aliased as 'o') using a INNER JOIN");
  });

  it("should analyze a GROUP BY query with aggregates", () => {
    const query = "SELECT category, COUNT(*) FROM products GROUP BY category;";
    const result = analyzeSql(query);
    expect(result.success).toBe(true);
    expect(result.complexity).toBe("INTERMEDIATE");
    expect(result.explanation).toContain("grouped by category to perform aggregate calculations");
  });

  it("should handle invalid SQL gracefully", () => {
    const query = "SELECT * FROM TABLE users WHERE;";
    const result = analyzeSql(query);
    expect(result.success).toBe(false);
    expect(result.error).toContain("Syntax Error");
  });

  it("should reject non-SELECT statements without executing them", () => {
    const result = analyzeSql("DROP TABLE users;");
    expect(result.success).toBe(false);
    expect(result.error).toContain("Only SELECT queries are supported");
  });

  it("should reject input longer than 5000 characters", () => {
    const result = analyzeSql(`SELECT '${"a".repeat(5000)}';`);
    expect(result.success).toBe(false);
    expect(result.error).toContain("maximum 5000 characters");
  });

  it("analyzes every shipped example cleanly without silent failures", () => {
    for (const example of ALL_SQL_EXAMPLES) {
      const result = analyzeSql(example.query);
      expect(result.success, `Example #${example.id} (${example.title}) failed: ${result.error}`).toBe(true);
      expect(result.explanation).toBeTruthy();
      expect(result.breakdown && result.breakdown.length > 0).toBe(true);
      expect(result.flowSteps && result.flowSteps.length > 0).toBe(true);
      expect(result.optimizationTips && result.optimizationTips.length > 0).toBe(true);
      expect(buildVisualPipeline(result).length).toBeGreaterThan(0);
    }

    const subqueryExample = ALL_SQL_EXAMPLES.find(ex => ex.id === 7)!;
    const subqueryResult = analyzeSql(subqueryExample.query);
    expect(subqueryResult.complexity).not.toBe("SIMPLE");
    expect(subqueryResult.explanation?.toLowerCase()).toContain("subquery");
    expect(subqueryResult.explanation).toContain("1000");

    const windowExample = ALL_SQL_EXAMPLES.find(ex => ex.id === 9)!;
    const windowResult = analyzeSql(windowExample.query);
    expect(windowResult.success).toBe(true);
    expect(windowResult.complexity).toBe("ADVANCED");
    expect(windowResult.explanation?.toUpperCase()).toContain("ROW_NUMBER");
  });

  it("explains CTEs and window functions as ADVANCED and avoids recommending indexes on computed aliases", () => {
    const query = `
      WITH paid_orders AS (
        SELECT user_id, total
        FROM orders
        WHERE status = 'paid'
      )
      SELECT user_id, total, ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY total DESC) AS rn
      FROM paid_orders
      WHERE rn <= 3;
    `;
    const result = analyzeSql(query);

    expect(result.success).toBe(true);
    expect(result.complexity).toBe("ADVANCED");
    expect(result.explanation).toContain("paid_orders");
    expect(result.explanation?.toUpperCase()).toContain("ROW_NUMBER");
    expect(result.breakdown?.some(item => item.clause.startsWith("WITH "))).toBe(true);
    expect(
      result.optimizationTips?.some(tip =>
        tip.includes("columns (rn)") || tip.includes("on rn"),
      ),
    ).toBe(false);
  });

  it("explains DISTINCT and formats string literals, NULL checks, IN lists, and BETWEEN ranges", () => {
    const query =
      "SELECT DISTINCT o.id FROM orders o WHERE o.status = 'paid' AND o.deleted_at IS NOT NULL AND o.cancelled_at IS NULL AND o.tier IN (1, 2, 3) AND o.total BETWEEN 10 AND 500;";
    const result = analyzeSql(query);

    expect(result.success).toBe(true);
    expect(result.explanation).toContain("DISTINCT");
    expect(result.explanation).toContain("'paid'");
    expect(result.explanation).toContain("IS NOT NULL");
    expect(result.explanation).toContain("IS NULL");
    expect(result.explanation).toContain("IN (1, 2, 3)");
    expect(result.explanation).toContain("BETWEEN 10 AND 500");
    expect(result.flowSteps?.some(step => step.includes("DISTINCT"))).toBe(true);
  });

  it("surfaces a coverage warning and non-SIMPLE complexity for UNION queries", () => {
    const result = analyzeSql("SELECT id FROM users UNION SELECT id FROM admins;");

    expect(result.success).toBe(true);
    expect(result.complexity).not.toBe("SIMPLE");
    expect(result.warnings && result.warnings.length > 0).toBe(true);
  });

  it("handles comma joins without dropping tables and resolves table aliases in index tips", () => {
    const result = analyzeSql(
      "SELECT u.name FROM users u, orders o WHERE u.id = o.user_id AND COALESCE(u.active, 1) = 1;",
    );

    expect(result.success).toBe(true);
    expect(result.complexity).toBe("INTERMEDIATE");
    expect(result.explanation).toContain("'orders'");
    expect(result.breakdown?.some(b => b.clause.startsWith("COMMA JOIN orders"))).toBe(true);
    expect(result.optimizationTips?.some(tip => tip.includes("INNER JOIN"))).toBe(true);
    expect(result.optimizationTips?.some(tip => tip.includes("'users.id'"))).toBe(true);
    expect(result.optimizationTips?.some(tip => tip.includes("'orders.user_id'"))).toBe(true);
    expect(result.optimizationTips?.some(tip => tip.includes("'users.active'"))).toBe(true);
    expect(result.optimizationTips?.some(tip => tip.includes("'u.active'"))).toBe(false);
  });

  it("formats and explains LIMIT OFFSET, MySQL LIMIT offset,count, JOIN USING, and COUNT(DISTINCT)", () => {
    const pgLimit = analyzeSql(
      "SELECT COUNT(DISTINCT o.user_id) AS buyers FROM orders o INNER JOIN users u USING (user_id) LIMIT 10 OFFSET 5;",
    );
    expect(pgLimit.success).toBe(true);
    expect(pgLimit.explanation).toContain("DISTINCT");
    expect(pgLimit.explanation).toContain("USING (user_id)");
    expect(pgLimit.explanation).toContain("skips the first 5");
    expect(pgLimit.explanation).toContain("maximum of 10");
    expect(pgLimit.breakdown?.some(b => b.clause === "LIMIT 10 OFFSET 5")).toBe(true);
    expect(pgLimit.optimizationTips?.some(tip => tip.includes("JOIN USING"))).toBe(true);

    const mysqlLimit = analyzeSql("SELECT id FROM users LIMIT 5, 10;");
    expect(mysqlLimit.success).toBe(true);
    expect(mysqlLimit.explanation).toContain("skips the first 5");
    expect(mysqlLimit.explanation).toContain("maximum of 10");
  });

  it("detects nested subqueries and window functions in ORDER BY", () => {
    const nested = analyzeSql(
      "SELECT id FROM users ORDER BY ROW_NUMBER() OVER (ORDER BY id DESC);",
    );
    expect(nested.success).toBe(true);
    expect(nested.complexity).toBe("ADVANCED");
  });

  it("blocks stacked SQL injection, destructive queries, null bytes, and pathological nesting DoS", () => {
    const stacked = analyzeSql("SELECT * FROM users; DROP TABLE users;");
    expect(stacked.success).toBe(false);
    expect(stacked.error).toContain("Multiple Queries");

    const del = analyzeSql("DELETE FROM users WHERE 1=1;");
    expect(del.success).toBe(false);
    expect(del.error).toContain("Only SELECT queries are supported");

    const nullByte = analyzeSql("SELECT id FROM users\u0000;");
    expect(nullByte.success).toBe(false);
    expect(nullByte.error).toContain("control characters");

    const deepParens = `${"(".repeat(40)}SELECT 1${")".repeat(40)}`;
    const nestedDos = analyzeSql(deepParens);
    expect(nestedDos.success).toBe(false);
    expect(nestedDos.error).toContain("Nesting Limit Exceeded");

    const osLiteral = analyzeSql("SELECT '$(rm -rf /)' AS cmd FROM dual;");
    expect(osLiteral.success).toBe(true);
    expect(osLiteral.explanation).toContain("'$(rm -rf /)'");
  });
});
