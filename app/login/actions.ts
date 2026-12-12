"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type LoginState = { status: "idle" | "sent" | "error"; message?: string };

export async function sendMagicLink(
  _prev: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const allowed = process.env.ALLOWED_EMAIL?.trim().toLowerCase();

  if (!allowed) {
    return { status: "error", message: "Login isn't configured (ALLOWED_EMAIL is missing)." };
  }
  if (!email) {
    return { status: "error", message: "Enter your email." };
  }
  // Only one person uses this app. Don't send links to anyone else.
  if (email !== allowed) {
    return { status: "error", message: "This email can't sign in here." };
  }

  const h = await headers();
  const origin =
    h.get("origin") ??
    `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    // The email link goes via Supabase, then to our callback route
    // (app/auth/confirm/route.ts). This URL must be in Supabase's
    // Redirect URLs allow-list, or Supabase falls back to the Site URL.
    options: { emailRedirectTo: `${origin}/auth/confirm` },
  });

  if (error) {
    return { status: "error", message: error.message };
  }
  return { status: "sent" };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
