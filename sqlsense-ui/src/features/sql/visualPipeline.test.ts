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
});
