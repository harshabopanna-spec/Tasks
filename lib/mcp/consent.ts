/**
 * Where an approved sign-in may be sent. Anyone can *register* an app with
 * our sign-in server (Claude needs that), so the consent page only allows
 * approving requests that return to Claude's own callback. A look-alike app
 * asking for access is refused even if someone clicks Allow.
 */
export const TRUSTED_REDIRECT_URIS = [
  "https://claude.ai/api/mcp/auth_callback",
  "https://claude.com/api/mcp/auth_callback",
] as const;

export function isTrustedRedirect(uri: string | null | undefined): boolean {
  return (TRUSTED_REDIRECT_URIS as readonly string[]).includes(uri ?? "");
}
