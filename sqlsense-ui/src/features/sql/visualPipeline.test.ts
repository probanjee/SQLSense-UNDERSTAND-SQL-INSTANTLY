import { describe, expect, it } from "vitest";
import { analyzeSql } from "./analyzeSql";
import { buildVisualPipeline } from "./visualPipeline";

describe("SQL visual pipeline builder", () => {
  it("orders clauses by SQL execution order rather than written order", () => {
    const analysis = analyzeSql(
      "SELECT u.name, COUNT(o.id) FROM users u LEFT JOIN orders o ON u.id = o.user_id WHERE u.active = 1 GROUP BY u.name HAVING COUNT(o.id) > 0 ORDER BY u.name ASC LIMIT 10;",
    );
    const stages = buildVisualPipeline(analysis);

    expect(stages.map(s => s.kind)).toEqual([
      "from",
      "join",
      "where",
      "groupby",
      "having",
      "select",
      "orderby",
      "limit",
    ]);
    expect(stages[0].writtenPosition).toBe(2);
    expect(stages[5].writtenPosition).toBe(1);
    expect(stages[5].hasAggregate).toBe(true);
    expect(stages[1].joinType).toBe("LEFT");
    expect(stages[1].joinTable).toBe("orders");
    expect(stages[7].limitValue).toBe("10");
  });

  it("returns an empty array for failed or null analysis", () => {
    expect(buildVisualPipeline(null)).toEqual([]);
    expect(buildVisualPipeline(analyzeSql("DROP TABLE users;"))).toEqual([]);
  });

  it("includes CTE and DISTINCT stages in execution order for advanced queries", () => {
    const analysis = analyzeSql(
      "WITH paid AS (SELECT user_id, total FROM orders WHERE status = 'paid') SELECT DISTINCT user_id, ROW_NUMBER() OVER (ORDER BY total DESC) AS rn FROM paid;",
    );
    const stages = buildVisualPipeline(analysis);

    expect(stages[0].kind).toBe("cte");
    expect(stages.some(s => s.kind === "select" && s.hasWindow)).toBe(true);
    expect(stages.some(s => s.kind === "distinct")).toBe(true);
    const selectIdx = stages.findIndex(s => s.kind === "select");
    const distinctIdx = stages.findIndex(s => s.kind === "distinct");
    expect(distinctIdx).toBe(selectIdx + 1);
  });

  it("includes comma joins and LIMIT OFFSET stages accurately", () => {
    const analysis = analyzeSql(
      "SELECT u.id FROM users u, orders o WHERE u.id = o.user_id LIMIT 10 OFFSET 5;",
    );
    const stages = buildVisualPipeline(analysis);

    const joinStage = stages.find(s => s.kind === "join");
    const limitStage = stages.find(s => s.kind === "limit");
    expect(joinStage?.joinType).toBe("COMMA");
    expect(joinStage?.joinTable).toBe("orders");
    expect(limitStage?.limitValue).toBe("10 OFFSET 5");
  });
});
