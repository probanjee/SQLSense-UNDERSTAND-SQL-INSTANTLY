export type PracticeDifficulty = "EASY" | "INTERMEDIATE" | "HARD";

export interface TableSchema {
  name: string;
  columns: string[];
}

export interface PracticeQuestion {
  id: number;
  difficulty: PracticeDifficulty;
  title: string;
  category: string;
  tables: TableSchema[];
  prompt: string;
  hint: string;
  solutionSql: string;
}

export interface PracticeValidationResult {
  passed: boolean;
  message: string;
  checks: Array<{
    label: string;
    passed: boolean;
  }>;
}
