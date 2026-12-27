"use client";

const LOCAL_PRACTICE_STORAGE_KEY = "sqlsense_practice_solved_ids_v1";

function sanitizeSolvedIds(raw: unknown): number[] {
  if (!Array.isArray(raw)) return [];
  const valid = new Set<number>();
  for (const item of raw) {
    if (
      typeof item === "number" &&
      Number.isInteger(item) &&
      item >= 1 &&
      item <= 300
    ) {
      valid.add(item);
    }
  }
  return Array.from(valid).sort((a, b) => a - b);
}

export function readLocalSolvedIds(): number[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_PRACTICE_STORAGE_KEY);
    if (!raw) return [];
    return sanitizeSolvedIds(JSON.parse(raw));
  } catch {
    return [];
  }
}

export function writeLocalSolvedIds(ids: number[]): void {
  if (typeof window === "undefined") return;
  try {
    const clean = sanitizeSolvedIds(ids);
    window.localStorage.setItem(
      LOCAL_PRACTICE_STORAGE_KEY,
      JSON.stringify(clean),
    );
  } catch {
    // Ignore storage quota or private-browsing blocks.
  }
}

export async function loadPracticeProgress(
  isAuthenticated: boolean,
): Promise<number[]> {
  const localIds = readLocalSolvedIds();
  if (!isAuthenticated) {
    return localIds;
  }

  try {
    const res = await fetch("/api/practice/progress", {
      method: "GET",
      credentials: "same-origin",
      cache: "no-store",
    });

    if (!res.ok) {
      return localIds;
    }

    const body = (await res.json()) as { solvedIds?: unknown };
    const serverIds = sanitizeSolvedIds(body.solvedIds);

    const missingOnServer = localIds.filter((id) => !serverIds.includes(id));
    if (missingOnServer.length > 0) {
      const mergeRes = await fetch("/api/practice/progress", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mergeIds: missingOnServer }),
      });

      if (mergeRes.ok) {
        const mergedBody = (await mergeRes.json()) as { solvedIds?: unknown };
        const mergedIds = sanitizeSolvedIds(mergedBody.solvedIds);
        writeLocalSolvedIds([]);
        return mergedIds;
      }
    }

    return serverIds;
  } catch {
    return localIds;
  }
}

export async function savePracticeQuestionProgress(
  questionId: number,
  solved: boolean,
  isAuthenticated: boolean,
): Promise<number[]> {
  if (!isAuthenticated) {
    const current = new Set(readLocalSolvedIds());
    if (solved) {
      current.add(questionId);
    } else {
      current.delete(questionId);
    }
    const next = Array.from(current).sort((a, b) => a - b);
    writeLocalSolvedIds(next);
    return next;
  }

  const res = await fetch("/api/practice/progress", {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ questionId, solved }),
  });

  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error || "Unable to update practice progress.");
  }

  const body = (await res.json()) as { solvedIds?: unknown };
  return sanitizeSolvedIds(body.solvedIds);
}
