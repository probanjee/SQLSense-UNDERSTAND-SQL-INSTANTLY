export type OAuthProvider = "github" | "google";

const OAUTH_ERROR_MESSAGES: Record<string, string> = {
  cancelled: "Sign-in was cancelled.",
  email_required:
    "Your provider did not share a verified email address. Please ensure your primary email is verified on your account.",
  password_account_exists:
    "An email/password account with this address already exists. Please sign in with your password instead.",
  provider_disabled:
    "This sign-in provider is not configured yet. Add its Client ID and Client Secret to your environment variables.",
  not_configured:
    "Database or authentication environment variables are not configured yet.",
  oauth_failed: "Unable to complete OAuth sign-in. Please try again.",
};

/** Maps a fixed OAuth error query code to a safe user-facing message. */
export function getOAuthErrorMessage(code: string | null): string | null {
  if (!code) return null;
  return Object.prototype.hasOwnProperty.call(OAUTH_ERROR_MESSAGES, code)
    ? OAUTH_ERROR_MESSAGES[code]
    : OAUTH_ERROR_MESSAGES.oauth_failed;
}

/** Returns the Next.js API route that starts the OAuth flow for a provider. */
export function getOAuthStartPath(provider: OAuthProvider): string {
  return `/api/auth/oauth/${provider}`;
}
