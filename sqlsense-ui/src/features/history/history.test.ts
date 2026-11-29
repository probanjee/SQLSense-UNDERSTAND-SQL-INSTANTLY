import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { savedQuerySchema } from "./validation";
import { fetchSavedQueries, saveQuery, deleteSavedQuery } from "./historyService";

describe("Query History and Validation", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetAllMocks();
  });

  describe("Validation Schema (savedQuerySchema)", () => {
    it("should validate a correct saved query payload", () => {
      const payload = {
        query_text: "SELECT * FROM users",
        explanation: "Retrieves all users",
        complexity: "SIMPLE",
        optimization_tips: ["Add limit"],
      };

      const result = savedQuerySchema.safeParse(payload);
      expect(result.success).toBe(true);
    });

    it("should fail validation if query_text is empty", () => {
      const payload = {
        query_text: "",
        explanation: "Retrieves all users",
        complexity: "SIMPLE",
        optimization_tips: [],
      };

      const result = savedQuerySchema.safeParse(payload);
      expect(result.success).toBe(false);
    });

    it("should fail validation if complexity is invalid", () => {
      const payload = {
        query_text: "SELECT * FROM users",
        explanation: "Retrieves all users",
        complexity: "VERY_HARD",
        optimization_tips: [],
      };

      const result = savedQuerySchema.safeParse(payload);
      expect(result.success).toBe(false);
    });
  });

  describe("History Service API Operations", () => {
    it("should fetch saved queries correctly", async () => {
      const mockQueries = [
        {
          id: "507f1f77bcf86cd799439011",
          user_id: "507f1f77bcf86cd799439012",
          query_text: "SELECT * FROM users",
          explanation: "Retrieves all users",
          complexity: "SIMPLE",
          optimization_tips: [],
          created_at: "2026-06-21T12:00:00Z",
        },
      ];

      fetchMock.mockResolvedValue({
        ok: true,
        json: async () => ({ queries: mockQueries }),
      });

      const result = await fetchSavedQueries();
      expect(fetchMock).toHaveBeenCalledWith("/api/queries", {
        method: "GET",
        credentials: "same-origin",
        cache: "no-store",
      });
      expect(result).toEqual(mockQueries);
    });

    it("should save a valid query explanation", async () => {
      const payload = {
        query_text: "SELECT * FROM users",
        explanation: "Retrieves all users",
        complexity: "SIMPLE" as const,
        optimization_tips: ["Add index"],
      };

      const mockSaved = {
        id: "507f1f77bcf86cd799439013",
        user_id: "507f1f77bcf86cd799439012",
        ...payload,
        created_at: "2026-06-21T12:05:00Z",
      };

      fetchMock.mockResolvedValue({
        ok: true,
        json: async () => ({ query: mockSaved }),
      });

      const result = await saveQuery(payload);
      expect(fetchMock).toHaveBeenCalledWith("/api/queries", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });
      expect(result).toEqual(mockSaved);
    });

    it("should throw validation error when saving invalid payload shape", async () => {
      const invalidPayload = {
        query_text: "",
        explanation: "Retrieves all users",
        complexity: "SIMPLE" as const,
        optimization_tips: [],
      };

      await expect(saveQuery(invalidPayload)).rejects.toThrow("Validation Error");
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it("should delete query by MongoDB ObjectId", async () => {
      fetchMock.mockResolvedValue({
        ok: true,
        json: async () => ({ ok: true }),
      });

      const queryId = "507f1f77bcf86cd799439011";
      await deleteSavedQuery(queryId);
      expect(fetchMock).toHaveBeenCalledWith(`/api/queries/${queryId}`, {
        method: "DELETE",
        credentials: "same-origin",
      });
    });

    it("should reject an invalid query ID before deletion", async () => {
      await expect(deleteSavedQuery("not-an-object-id")).rejects.toThrow(
        "Invalid saved query ID",
      );
      expect(fetchMock).not.toHaveBeenCalled();
    });
  });
});
