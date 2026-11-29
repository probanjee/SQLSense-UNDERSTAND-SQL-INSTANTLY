import { NextRequest, NextResponse } from "next/server";
import { getRequestSession } from "@/lib/auth/session";

export async function GET(request: NextRequest) {
  const user = await getRequestSession(request);
  return NextResponse.json({ user }, { status: 200 });
}
