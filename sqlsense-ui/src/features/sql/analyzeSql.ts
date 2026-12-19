import { inspectSqlFeatures } from "./astUtils";
import { determineComplexity } from "./complexity";
import { generateExplanationAndBreakdown } from "./explainer";
import { getQueryFlow } from "./flow";
import { getOptimizationTips } from "./optimizer";
import { parseSql } from "./parser";
import { AnalysisResult } from "./types";
import { sqlQuerySchema } from "./validation";

export function analyzeSql(query: string): AnalysisResult {
  const validation = sqlQuerySchema.safeParse(query);
  if (!validation.success) {
    return {
      success: false,
      error:
        validation.error.issues[0]?.message || "Invalid SQL query input.",
    };
  }

  const validatedQuery = validation.data;

  try {
    const ast = parseSql(validatedQuery);
    const features = inspectSqlFeatures(ast);
    const complexityResult = determineComplexity(ast);
    const optimizationTips = getOptimizationTips(ast);
    const flowSteps = getQueryFlow(ast);
    const { explanation, breakdown } = generateExplanationAndBreakdown(ast);

    const confidence = complexityResult.level === "ADVANCED" ? 90 : 95;

    return {
      success: true,
      query: validatedQuery,
      explanation,
      breakdown,
      complexity: complexityResult.level,
      complexityReason: complexityResult.reason,
      confidence,
      optimizationTips,
      flowSteps,
      warnings: features.warnings,
    };
  } catch (err: unknown) {
    const message =
      err instanceof Error
        ? err.message
        : "An unexpected error occurred during SQL analysis.";
    return {
      success: false,
      error: message,
    };
  }
}
