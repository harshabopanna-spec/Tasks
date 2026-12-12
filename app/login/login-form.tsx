"use client";

import { useSearchParams } from "next/navigation";
import { useActionState } from "react";
import { sendMagicLink, type LoginState } from "./actions";

export function LoginForm() {
  const linkError = useSearchParams().get("error");
  const [state, action, pending] = useActionState<LoginState, FormData>(
    sendMagicLink,
    { status: "idle" },
  );

  if (state.status === "sent") {
    return (
      <p className="text-stone-600">
        Check your email for a sign-in link. You can close this tab.
      </p>
    );
  }

  const message = state.status === "error" ? state.message : linkError;

  return (
    <form action={action} className="flex flex-col gap-3">
      <label htmlFor="email" className="text-sm text-stone-600">
        Email
      </label>
      <input
        id="email"
        name="email"
        type="email"
        required
        autoFocus
        autoComplete="email"
        className="rounded-md border border-stone-300 bg-white px-3 py-2 outline-none focus:border-stone-500"
      />
      <button
        type="submit"
        disabled={pending}
        className="rounded-md bg-stone-800 px-3 py-2 text-white hover:bg-stone-700 disabled:opacity-60"
      >
        {pending ? "Sending…" : "Email me a sign-in link"}
      </button>
      {message && <p className="text-sm text-red-700">{message}</p>}
    </form>
  );
}
