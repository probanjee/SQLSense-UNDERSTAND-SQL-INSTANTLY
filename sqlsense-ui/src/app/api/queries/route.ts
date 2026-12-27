import { NextRequest, NextResponse } from "next/server";
import { SavedQuery } from "@/features/history/historyService";
import { savedQuerySchema } from "@/features/history/validation";
import {
  isSameOriginRequest,
  readJsonBodyWithLimit,
} from "@/lib/auth/origin";
import { checkRateLimit, rateLimitResponse } from "@/lib/auth/rateLimit";
import { serverErrorResponse } from "@/lib/auth/responses";
import { getRequestSession } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/db/mongoose";
import { DatabaseComplexity, SavedQueryModel } from "@/models/SavedQuery";

function toDatabaseComplexity(
  complexity: SavedQuery["complexity"],
): DatabaseComplexity {
  return `${complexity.charAt(0)}${complexity.slice(1).toLowerCase()}` as DatabaseComplexity;
}

function serializeSavedQuery(doc: {
  _id: { toString(): string };
  userId: { toString(): string };
  queryText: string;
  explanation: string;
  complexity: string;
  optimizationTips?: string[];
  createdAt: Date | string;
}): SavedQuery {
  return {
    id: doc._id.toString(),
    user_id: doc.userId.toString(),
    query_text: doc.queryText,
    explanation: doc.explanation,
    complexity: doc.complexity.toUpperCase() as SavedQuery["complexity"],
    optimization_tips: doc.optimizationTips ?? [],
    created_at:
      doc.createdAt instanceof Date
        ? doc.createdAt.toISOString()
        : String(doc.createdAt),
  };
}

export async function GET(request: NextRequest) {
  try {
    const session = await getRequestSession(request);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const readLimit = checkRateLimit(
      `queries:read:${session.id}`,
      60,
      60 * 1000,
    );
    if (!readLimit.allowed) {
      return rateLimitResponse(readLimit.retryAfterSeconds);
    }

    await connectToDatabase();

    const rawLimit = Number.parseInt(
      request.nextUrl.searchParams.get("limit") || "",
      10,
    );
    const limit =
      Number.isFinite(rawLimit) && rawLimit > 0
        ? Math.min(rawLimit, 200)
        : 100;

    const docs = await SavedQueryModel.find({ userId: session.id })
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    return NextResponse.json(
      { queries: docs.map(serializeSavedQuery) },
      { status: 200 },
    );
  } catch (error: unknown) {
    return serverErrorResponse(
      error,
      "Unable to load saved queries. Please try again.",
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    if (!isSameOriginRequest(request)) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    const session = await getRequestSession(request);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const writeLimit = checkRateLimit(
      `queries:save:${session.id}`,
      30,
      60 * 1000,
    );
    if (!writeLimit.allowed) {
      return rateLimitResponse(writeLimit.retryAfterSeconds);
    }

    const rawBody = await readJsonBodyWithLimit(request, 48 * 1024);
    if (!rawBody.ok) {
      return rawBody.response;
    }

    const parsed = savedQuerySchema.safeParse(rawBody.data);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: `Validation Error: ${parsed.error.issues[0]?.message || "Invalid payload structure"}`,
        },
        { status: 400 },
      );
    }

    await connectToDatabase();

    const created = await SavedQueryModel.create({
      userId: session.id,
      queryText: parsed.data.query_text,
      explanation: parsed.data.explanation,
      complexity: toDatabaseComplexity(parsed.data.complexity),
      optimizationTips: parsed.data.optimization_tips,
    });

    return NextResponse.json(
      { query: serializeSavedQuery(created) },
      { status: 201 },
    );
  } catch (error: unknown) {
    return serverErrorResponse(
      error,
      "Unable to save this query. Please try again.",
    );
  }
}
