import {
  createRemoteJWKSet,
  errors,
  jwtVerify,
  type JWTVerifyGetKey,
} from "jose";
import type { AuthInfo } from "@modelcontextprotocol/server";
import { SUPABASE_URL } from "@/lib/supabase/env";

/** Supabase Auth issues the passes Claude sends us. */
export const AUTH_ISSUER = `${SUPABASE_URL}/auth/v1`;

// Supabase's public signing keys, fetched on first use and cached by jose.
let supabaseKeys: JWTVerifyGetKey | undefined;
function getSupabaseKeys(): JWTVerifyGetKey {
  supabaseKeys ??= createRemoteJWKSet(
    new URL(`${AUTH_ISSUER}/.well-known/jwks.json`),
  );
  return supabaseKeys;
}

/**
 * Checks a pass (access token) from Claude. Returns who it belongs to, or
 * undefined if it isn't valid — the caller then answers 401.
 *
 * Accepted only if it is:
 * - signed by this Supabase project and not expired,
 * - for a signed-in user (role "authenticated"),
 * - issued through the OAuth "Allow access?" flow (has a client_id). A
 *   web-app session token is refused here, so the only way in is the
 *   consent screen.
 */
export async function verifyAccessToken(
  token: string | undefined,
  keys?: JWTVerifyGetKey, // tests pass their own keys
): Promise<AuthInfo | undefined> {
  if (!token) return undefined;
  try {
    const { payload } = await jwtVerify(token, keys ?? getSupabaseKeys(), {
      issuer: AUTH_ISSUER,
      algorithms: ["ES256", "RS256"],
    });
    const clientId = payload.client_id;
    if (payload.role !== "authenticated" || !payload.sub) return undefined;
    if (typeof clientId !== "string" || !clientId) return undefined;
    return {
      token,
      clientId,
      scopes: typeof payload.scope === "string" ? payload.scope.split(" ") : [],
      expiresAt: payload.exp,
      extra: { userId: payload.sub },
    };
  } catch (e) {
    if (e instanceof errors.JOSEError) return undefined; // bad/expired pass
    throw e; // e.g. Supabase unreachable: a real error, not "signed out"
  }
}
