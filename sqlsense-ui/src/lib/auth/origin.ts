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

/** Returns true when cookies should carry the Secure attribute (HTTPS requests only). */
export function isSecureRequest(request: NextRequest): boolean {
  const forwardedProto = request.headers
    .get("x-forwarded-proto")
    ?.split(",")[0]
    ?.trim()
    .toLowerCase();
  if (forwardedProto) {
    return forwardedProto === "https";
  }
  return (
    getRequestOrigin(request).startsWith("https://") ||
    request.nextUrl.protocol === "https:"
  );
}
