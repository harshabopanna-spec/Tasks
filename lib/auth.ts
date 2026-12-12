import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/**
 * Returns a Supabase client signed in as the current user, or sends the
 * visitor to /login. Every page and server action that touches data calls
 * this first, so access is checked on the server for each request.
 */
export async function requireUser() {
  const db = await createClient();
  const { data } = await db.auth.getClaims();
  if (!data?.claims) redirect("/login");
  return { db, userId: data.claims.sub };
}
