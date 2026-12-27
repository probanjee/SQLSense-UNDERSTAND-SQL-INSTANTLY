import { savedQueryIdSchema, savedQuerySchema } from "./validation";

export interface SavedQuery {
  id: string;
  user_id: string;
  query_text: string;
  explanation: string;
  complexity: "SIMPLE" | "INTERMEDIATE" | "ADVANCED";
  optimization_tips: string[];
  created_at: string;
}

const complexityLevels = ["SIMPLE", "INTERMEDIATE", "ADVANCED"] as const;

export function normalizeSavedQuery(
  row: Omit<SavedQuery, "complexity"> & { complexity: string },
): SavedQuery {
  const complexity = row.complexity.toUpperCase();
  if (!complexityLevels.includes(complexity as SavedQuery["complexity"])) {
    throw new Error("Saved query data contains an invalid complexity value.");
  }

  return {
    ...row,
    complexity: complexity as SavedQuery["complexity"],
  };
}

export class QueryApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "QueryApiError";
    this.status = status;
  }
}

export async function fetchSavedQueries(): Promise<SavedQuery[]> {
  const response = await fetch("/api/queries", {
    method: "GET",
    credentials: "same-origin",
    cache: "no-store",
  });

  if (!response.ok) {
    throw new QueryApiError(
      "Unable to load saved queries. Please try again.",
      response.status,
    );
  }

  const body = (await response.json()) as {
    queries?: Array<Omit<SavedQuery, "complexity"> & { complexity: string }>;
  };

  return (body.queries || []).map(normalizeSavedQuery);
}

export async function saveQuery(payload: {
  query_text: string;
  explanation: string;
  complexity: "SIMPLE" | "INTERMEDIATE" | "ADVANCED";
  optimization_tips: string[];
}): Promise<SavedQuery> {
  const parsed = savedQuerySchema.safeParse(payload);
  if (!parsed.success) {
    throw new Error(
      `Validation Error: ${parsed.error.issues[0]?.message || "Invalid payload structure"}`,
    );
  }

  const response = await fetch("/api/queries", {
    method: "POST",
    credentials: "same-origin",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(parsed.data),
  });

  if (!response.ok) {
    throw new QueryApiError(
      "Unable to save this query. Please try again.",
      response.status,
    );
  }

  const body = (await response.json()) as {
    query?: Omit<SavedQuery, "complexity"> & { complexity: string };
  };

  if (!body.query) {
    throw new Error("No data returned from save operation.");
  }

  return normalizeSavedQuery(body.query);
}

export async function deleteSavedQuery(queryId: string): Promise<void> {
  const parsedId = savedQueryIdSchema.safeParse(queryId);
  if (!parsedId.success) {
    throw new Error("Invalid saved query ID.");
  }

  const response = await fetch(`/api/queries/${parsedId.data}`, {
    method: "DELETE",
    credentials: "same-origin",
  });

  if (!response.ok) {
    throw new QueryApiError(
      "Unable to delete this query. Please try again.",
      response.status,
    );
  }
}
