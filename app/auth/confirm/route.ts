import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { RETURN_TO_COOKIE, safeReturnPath } from "@/lib/return-to";
import { createClient } from "@/lib/supabase/server";

/**
 * Sign-in callback: `emailRedirectTo` in app/login/actions.ts points here.
 *
 * - ?code=…  The default Magic Link email ({{ .ConfirmationURL }}) sends you
 *   to Supabase, which verifies the link and redirects here with a one-time
 *   code. Exchanging it needs a cookie set when the link was requested, so
 *   open the link in the same browser you requested it from.
 * - ?token_hash=…&type=…  Kept for a custom email template, if one is ever
 *   set up; works in any browser.
 * - ?error_description=…  Supabase redirects here with this when the link
 *   has expired or was already used.
 *
 * Afterwards it goes back to the page you were on before signing in (saved
 * in a cookie by the proxy — see lib/return-to.ts), or to Today.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const code = searchParams.get("code");
  const linkError = searchParams.get("error_description");

  const supabase = await createClient();
  let error: { message: string } | null = null;

  if (linkError) {
    error = { message: linkError };
  } else if (tokenHash && type) {
    ({ error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type,
    }));
  } else if (code) {
    ({ error } = await supabase.auth.exchangeCodeForSession(code));
    if (error) {
      console.error("exchangeCodeForSession failed:", error.message);
      error = {
        message:
          "That sign-in link didn't work. Open it in the same browser you requested it from, or request a new one.",
      };
    }
  } else {
    error = { message: "The sign-in link is incomplete." };
  }

  if (error) {
    const url = new URL("/login", origin);
    url.searchParams.set("error", error.message);
    return NextResponse.redirect(url);
  }
  const returnTo =
    safeReturnPath(request.cookies.get(RETURN_TO_COOKIE)?.value) ?? "/today";
  const response = NextResponse.redirect(new URL(returnTo, origin));
  response.cookies.delete(RETURN_TO_COOKIE);
  return response;
}
