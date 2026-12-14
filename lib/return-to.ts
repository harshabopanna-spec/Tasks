/**
 * Where to go after signing in. When a signed-out visitor opens a page
 * (e.g. Claude's "Allow access?" page at /oauth/consent), the proxy saves
 * that address in this cookie; the sign-in callback sends them back to it.
 *
 * A cookie (rather than a URL parameter in the email link) fits the
 * same-browser rule: the magic link only works in the browser that asked for
 * it, which is also the browser holding this cookie.
 */
export const RETURN_TO_COOKIE = "return_to";
export const RETURN_TO_MAX_AGE = 60 * 60; // 1 hour, longer than a magic link lives

/**
 * Accepts only a path on this site, so the cookie can never send someone to
 * another website ("open redirect"). Returns null for anything else.
 */
export function safeReturnPath(
  value: string | null | undefined,
): string | null {
  if (!value || value.length > 2000) return null;
  if (!value.startsWith("/")) return null; // must be a path on this site
  if (value.startsWith("//") || value.startsWith("/\\")) return null; // "//evil.com" is another site
  if (/[\u0000-\u001f]/.test(value)) return null;
  // Never loop back into the sign-in pages themselves.
  if (/^\/(login|auth)(\/|\?|$)/.test(value)) return null;
  return value;
}
