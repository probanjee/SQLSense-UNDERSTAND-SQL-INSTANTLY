import { describe, expect, it } from "vitest";
import { tokenizeSql } from "./highlightSql";

describe("SQL syntax tokenizer", () => {
  it("preserves exact characters losslessly for editor overlay alignment", () => {
    const query = `-- active orders\nSELECT u.name, COUNT(o.id) AS total\nFROM users u\nLEFT JOIN orders o ON u.id = o.user_id\nWHERE o.status = 'paid''s' AND o.amount >= 100;\n/* end */`;
    const tokens = tokenizeSql(query);
    expect(tokens.map(token => token.text).join("")).toBe(query);
  });

  it("classifies SQL keywords, functions, strings, numbers, comments, and identifiers", () => {
    const tokens = tokenizeSql(
      "SELECT COUNT(id) FROM users WHERE age > 18 AND status = 'active' -- check",
    );

    expect(tokens.find(t => t.text === "SELECT")?.type).toBe("keyword");
    expect(tokens.find(t => t.text === "COUNT")?.type).toBe("function");
    expect(tokens.find(t => t.text === "users")?.type).toBe("identifier");
    expect(tokens.find(t => t.text === "18")?.type).toBe("number");
    expect(tokens.find(t => t.text === "'active'")?.type).toBe("string");
    expect(tokens.find(t => t.text === "-- check")?.type).toBe("comment");
  });
});
