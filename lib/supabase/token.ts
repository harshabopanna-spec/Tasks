import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "./env";

/**
 * Supabase client acting as the owner of an access token — used by the
 * connector, where Claude sends a token instead of a browser cookie.
 * Uses the publishable key, NOT the secret key: the database's Row Level
 * Security still decides what this client can see and change.
 */
export function createTokenClient(accessToken: string) {
  return createClient<Database>(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
