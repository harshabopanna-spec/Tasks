import "server-only";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/**
 * Returns a Supabase client signed in as the current user, or sends the
 * visitor to /login. Every page and server action that touches data calls
 * this first, so access is checked on the server for each request.
 */
export async function requireUser() {
  // Checking the session reads the clock (token expiry), and callers go on
  // to compute "today". io() tells Next.js this is per-request work, so it
  // isn't baked into the prerendered page shell.
  await io();
  const db = await createClient();
  const { data } = await db.auth.getClaims();
  if (!data?.claims) redirect("/login");
  return { db, userId: data.claims.sub };
}
