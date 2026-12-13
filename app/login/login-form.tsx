"use client";

import { useSearchParams } from "next/navigation";
import { useActionState } from "react";
import { sendMagicLink, type LoginState } from "./actions";
import { errorText, field, primaryButton } from "@/components/styles";

export function LoginForm() {
  const linkError = useSearchParams().get("error");
  const [state, action, pending] = useActionState<LoginState, FormData>(
    sendMagicLink,
    { status: "idle" },
  );

  if (state.status === "sent") {
    return (
      <p className="text-muted">
        Check your email for a sign-in link. You can close this tab.
      </p>
    );
  }

  const message = state.status === "error" ? state.message : linkError;

  return (
    <form action={action} className="flex flex-col gap-3">
      <label htmlFor="email" className="text-sm text-muted">
        Email
      </label>
      <input
        id="email"
        name="email"
        type="email"
        required
        autoFocus
        autoComplete="email"
        className={`${field} px-3 py-2 text-base`}
      />
      <button
        type="submit"
        disabled={pending}
        className={`${primaryButton} py-2`}
      >
        {pending ? "Sending…" : "Email me a sign-in link"}
      </button>
      {message && <p className={errorText}>{message}</p>}
    </form>
  );
}
