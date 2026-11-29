import { NextRequest, NextResponse } from "next/server";
import { isSecureRequest } from "@/lib/auth/origin";
import { clearSessionCookie } from "@/lib/auth/session";

export async function POST(request: NextRequest) {
  const response = NextResponse.json({ ok: true }, { status: 200 });
  clearSessionCookie(response, isSecureRequest(request));
  return response;
}
