import { NextRequest } from "next/server";

/**
 * Resolves the application origin from APP_URL when configured, otherwise from the incoming request URL.
 */
export function getRequestOrigin(request: NextRequest): string {
  const configuredUrl = process.env.APP_URL?.trim();
  if (configuredUrl) {
    return configuredUrl.replace(/\/+$/, "");
  }
  return request.nextUrl.origin;
}

/** Returns true when cookies should carry the Secure attribute. */
export function isSecureRequest(request: NextRequest): boolean {
  return (
    process.env.NODE_ENV === "production" ||
    getRequestOrigin(request).startsWith("https://")
  );
}
