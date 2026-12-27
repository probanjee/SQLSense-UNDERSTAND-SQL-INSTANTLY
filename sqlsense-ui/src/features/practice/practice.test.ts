import { describe, expect, it } from "vitest";
import { analyzeSql } from "../sql/analyzeSql";
import {
  ALL_PRACTICE_QUESTIONS,
  EASY_QUESTIONS,
  HARD_QUESTIONS,
  INTERMEDIATE_QUESTIONS,
  getPracticeQuestionById,
} from "./questions";
import { validatePracticeSolution } from "./validator";

describe("SQL practice curriculum (300 questions)", () => {
  it("contains exactly 100 Easy, 100 Intermediate, and 100 Hard questions", () => {
    expect(EASY_QUESTIONS).toHaveLength(100);
    expect(INTERMEDIATE_QUESTIONS).toHaveLength(100);
    expect(HARD_QUESTIONS).toHaveLength(100);
    expect(ALL_PRACTICE_QUESTIONS).toHaveLength(300);

    const ids = ALL_PRACTICE_QUESTIONS.map((q) => q.id);
    expect(new Set(ids).size).toBe(300);

    ALL_PRACTICE_QUESTIONS.forEach((question, index) => {
      expect(question.id).toBe(index + 1);
      expect(question.title.trim().length).toBeGreaterThan(3);
      expect(question.category.trim().length).toBeGreaterThan(1);
      expect(question.prompt.trim().length).toBeGreaterThan(10);
      expect(question.hint.trim().length).toBeGreaterThan(5);
      expect(question.tables.length).toBeGreaterThanOrEqual(1);
      expect(getPracticeQuestionById(question.id)).toEqual(question);
    });
  });

  it("parses and validates every reference solution across all 300 questions", () => {
    for (const question of ALL_PRACTICE_QUESTIONS) {
      const validation = validatePracticeSolution(
        question.solutionSql,
        question,
      );
      expect(
        validation.passed,
        `Question #${question.id} (${question.title}) failed validation: ${validation.message}`,
      ).toBe(true);

      const explanation = analyzeSql(question.solutionSql);
      expect(
        explanation.success,
        `Question #${question.id} (${question.title}) failed analyzeSql: ${explanation.error}`,
      ).toBe(true);
    }
  });

  it("rejects wrong tables, missing clauses, and non-SELECT statements", () => {
    const q1 = getPracticeQuestionById(1)!;
    const wrongTable = validatePracticeSolution(
      "SELECT name FROM orders WHERE is_active = 1;",
      q1,
    );
    expect(wrongTable.passed).toBe(false);
    expect(wrongTable.checks.some((c) => !c.passed)).toBe(true);

    const qHaving = getPracticeQuestionById(121)!;
    const missingHaving = validatePracticeSolution(
      "SELECT country, COUNT(*) AS user_count FROM users GROUP BY country;",
      qHaving,
    );
    expect(missingHaving.passed).toBe(false);

    const qWindow = getPracticeQuestionById(246)!;
    const missingWindow = validatePracticeSolution(
      "SELECT name, department_id, salary FROM employees;",
      qWindow,
    );
    expect(missingWindow.passed).toBe(false);

    const nonSelect = validatePracticeSolution(
      "DELETE FROM users WHERE id = 1;",
      q1,
    );
    expect(nonSelect.passed).toBe(false);
  });
});
