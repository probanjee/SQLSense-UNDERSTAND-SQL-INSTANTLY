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
});
