import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getPracticeQuestionById } from "@/features/practice/questions";
import {
  isSameOriginRequest,
  readJsonBodyWithLimit,
} from "@/lib/auth/origin";
import { checkRateLimit, rateLimitResponse } from "@/lib/auth/rateLimit";
import { serverErrorResponse } from "@/lib/auth/responses";
import { getRequestSession } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/db/mongoose";
import { PracticeProgressModel } from "@/models/PracticeProgress";

const progressBodySchema = z.union([
  z.object({
    questionId: z.number().int().min(1).max(300),
    solved: z.boolean().optional().default(true),
  }),
  z.object({
    mergeIds: z.array(z.number().int().min(1).max(300)).min(1).max(300),
  }),
]);

function normalizeSolvedIds(raw: unknown): number[] {
  if (!Array.isArray(raw)) return [];
  const valid = new Set<number>();
  for (const item of raw) {
    if (typeof item === "number" && Number.isInteger(item) && item >= 1 && item <= 300) {
      valid.add(item);
    }
  }
  return Array.from(valid).sort((a, b) => a - b);
}

export async function GET(request: NextRequest) {
  try {
    const session = await getRequestSession(request);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const limitResult = checkRateLimit(
      `practice:read:${session.id}`,
      60,
      60 * 1000,
    );
    if (!limitResult.allowed) {
      return rateLimitResponse(limitResult.retryAfterSeconds);
    }

    await connectToDatabase();

    const doc = await PracticeProgressModel.findOne({ userId: session.id }).lean();
    return NextResponse.json(
      { solvedIds: normalizeSolvedIds(doc?.solvedIds) },
      { status: 200 },
    );
  } catch (error: unknown) {
    return serverErrorResponse(
      error,
      "Unable to load practice progress. Please try again.",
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

    const limitResult = checkRateLimit(
      `practice:write:${session.id}`,
      60,
      60 * 1000,
    );
    if (!limitResult.allowed) {
      return rateLimitResponse(limitResult.retryAfterSeconds);
    }

    const rawBody = await readJsonBodyWithLimit(request, 8 * 1024);
    if (!rawBody.ok) {
      return rawBody.response;
    }

    const parsed = progressBodySchema.safeParse(rawBody.data);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ||
            "Invalid practice progress payload.",
        },
        { status: 400 },
      );
    }

    await connectToDatabase();

    if ("mergeIds" in parsed.data) {
      const validIds = parsed.data.mergeIds.filter(
        (id) => getPracticeQuestionById(id) !== null,
      );
      if (validIds.length === 0) {
        const existing = await PracticeProgressModel.findOne({
          userId: session.id,
        }).lean();
        return NextResponse.json(
          { solvedIds: normalizeSolvedIds(existing?.solvedIds) },
          { status: 200 },
        );
      }

      const updated = await PracticeProgressModel.findOneAndUpdate(
        { userId: session.id },
        { $addToSet: { solvedIds: { $each: validIds } } },
        { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
      ).lean();

      return NextResponse.json(
        { solvedIds: normalizeSolvedIds(updated?.solvedIds) },
        { status: 200 },
      );
    }

    const { questionId, solved } = parsed.data;
    if (!getPracticeQuestionById(questionId)) {
      return NextResponse.json(
        { error: "Practice question not found." },
        { status: 404 },
      );
    }

    const updated = solved
      ? await PracticeProgressModel.findOneAndUpdate(
          { userId: session.id },
          { $addToSet: { solvedIds: questionId } },
          { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
        ).lean()
      : await PracticeProgressModel.findOneAndUpdate(
          { userId: session.id },
          { $pull: { solvedIds: questionId } },
          { returnDocument: "after" },
        ).lean();

    return NextResponse.json(
      { solvedIds: normalizeSolvedIds(updated?.solvedIds) },
      { status: 200 },
    );
  } catch (error: unknown) {
    return serverErrorResponse(
      error,
      "Unable to save practice progress. Please try again.",
    );
  }
}
