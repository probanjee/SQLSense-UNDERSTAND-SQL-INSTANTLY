import { NextRequest, NextResponse } from "next/server";
import { savedQueryIdSchema } from "@/features/history/validation";
import { serverErrorResponse } from "@/lib/auth/responses";
import { getRequestSession } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/db/mongoose";
import { SavedQueryModel } from "@/models/SavedQuery";

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await getRequestSession(request);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const { id } = await context.params;
    const parsedId = savedQueryIdSchema.safeParse(id);
    if (!parsedId.success) {
      return NextResponse.json(
        { error: "Invalid saved query ID." },
        { status: 400 },
      );
    }

    await connectToDatabase();

    const deleted = await SavedQueryModel.findOneAndDelete({
      _id: parsedId.data,
      userId: session.id,
    });

    if (!deleted) {
      return NextResponse.json(
        { error: "Saved query not found." },
        { status: 404 },
      );
    }

    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (error: unknown) {
    return serverErrorResponse(
      error,
      "Unable to delete this query. Please try again.",
    );
  }
}
