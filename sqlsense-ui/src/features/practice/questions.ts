import { EASY_QUESTIONS } from "./easyQuestions";
import { HARD_QUESTIONS } from "./hardQuestions";
import { INTERMEDIATE_QUESTIONS } from "./intermediateQuestions";
import { PracticeDifficulty, PracticeQuestion } from "./types";

export { EASY_QUESTIONS, INTERMEDIATE_QUESTIONS, HARD_QUESTIONS };

export const ALL_PRACTICE_QUESTIONS: PracticeQuestion[] = [
  ...EASY_QUESTIONS,
  ...INTERMEDIATE_QUESTIONS,
  ...HARD_QUESTIONS,
];

const QUESTION_BY_ID = new Map<number, PracticeQuestion>(
  ALL_PRACTICE_QUESTIONS.map((question) => [question.id, question])
);

export function getPracticeQuestionById(id: number): PracticeQuestion | null {
  return QUESTION_BY_ID.get(id) ?? null;
}

export function getQuestionsByDifficulty(
  difficulty: PracticeDifficulty
): PracticeQuestion[] {
  if (difficulty === "EASY") return EASY_QUESTIONS;
  if (difficulty === "INTERMEDIATE") return INTERMEDIATE_QUESTIONS;
  return HARD_QUESTIONS;
}

export function getPracticeCategories(
  difficulty?: PracticeDifficulty
): string[] {
  const source = difficulty
    ? getQuestionsByDifficulty(difficulty)
    : ALL_PRACTICE_QUESTIONS;
  return Array.from(new Set(source.map((q) => q.category)));
}
