"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { isTrustedRedirect } from "@/lib/mcp/consent";

/**
 * Allow or deny Claude's request. The redirect target is re-checked here on
 * the server — the page's buttons are never trusted on their own.
 */
export async function decideConsent(
  authorizationId: string,
  decision: "approve" | "deny",
): Promise<void> {
  const { db } = await requireUser();

  const details = await db.auth.oauth.getAuthorizationDetails(authorizationId);
  if (details.error) {
    redirect(
      `/oauth/consent?authorization_id=${encodeURIComponent(authorizationId)}`,
    );
  }
  if (
    decision === "approve" &&
    "authorization_id" in details.data &&
    !isTrustedRedirect(details.data.redirect_uri)
  ) {
    throw new Error("Refusing to approve: this request isn't from Claude.");
  }

  const result =
    decision === "approve"
      ? await db.auth.oauth.approveAuthorization(authorizationId)
      : await db.auth.oauth.denyAuthorization(authorizationId);
  if (result.error) {
    console.error(`OAuth ${decision} failed:`, result.error.message);
    throw new Error(
      "Couldn't record your answer. Go back to Claude and try again.",
    );
  }
  // Back to Claude, carrying the one-time code (or the "denied" answer).
  redirect(result.data.redirect_url);
}
