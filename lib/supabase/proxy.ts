import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "@/lib/database.types";
import {
  RETURN_TO_COOKIE,
  RETURN_TO_MAX_AGE,
  safeReturnPath,
} from "@/lib/return-to";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "./env";

// Pages anyone can open without being signed in. The connector endpoint and
// its metadata do their own checks (a 401 with sign-in instructions for
// Claude), so they must not be redirected to the login page.
const PUBLIC_PATHS = ["/login", "/auth", "/api/mcp", "/.well-known"];

/**
 * Runs on every request (from proxy.ts): refreshes the login session cookie
 * and sends signed-out visitors to /login. This is only a convenience
 * redirect — the real protection is Row Level Security in the database.
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient<Database>(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
          Object.entries(headers).forEach(([key, value]) =>
            response.headers.set(key, value),
          );
        },
      },
    },
  );

  // Must run before anything else so a refreshed token gets written.
  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims);

  const path = request.nextUrl.pathname;
  const isPublic = PUBLIC_PATHS.some(
    (p) => path === p || path.startsWith(`${p}/`),
  );

  if (!signedIn && !isPublic) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    const redirect = NextResponse.redirect(url);
    // Keep any cookie changes (e.g. a cleared expired session).
    response.cookies.getAll().forEach((c) => redirect.cookies.set(c));
    // Remember where they were going, e.g. Claude's "Allow access?" page.
    const returnTo = safeReturnPath(path + request.nextUrl.search);
    if (returnTo) {
      redirect.cookies.set(RETURN_TO_COOKIE, returnTo, {
        httpOnly: true,
        sameSite: "lax",
        secure: request.nextUrl.protocol === "https:",
        path: "/",
        maxAge: RETURN_TO_MAX_AGE,
      });
    }
    return redirect;
  }

  return response;
}
