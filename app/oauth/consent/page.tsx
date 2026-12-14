import { redirect } from "next/navigation";
import { Suspense } from "react";
import { primaryButton, ghostButton } from "@/components/styles";
import { requireUser } from "@/lib/auth";
import { isTrustedRedirect } from "@/lib/mcp/consent";
import { decideConsent } from "./actions";

export const metadata = { title: "Allow access? · Tasks" };

/**
 * Supabase sends you here when Claude asks to connect (Authentication →
 * OAuth Server → authorization path). If you're signed out, the proxy sends
 * you to /login first and brings you back here afterwards.
 */
export default function ConsentPage({
  searchParams,
}: PageProps<"/oauth/consent">) {
  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <div className="w-full max-w-md rounded-xl border border-line bg-surface p-7 shadow-[0_1px_2px_rgb(52_69_76/0.04)]">
        <Suspense fallback={<p className="text-sm text-muted">Loading…</p>}>
          <Consent searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function Consent({
  searchParams,
}: {
  searchParams: PageProps<"/oauth/consent">["searchParams"];
}) {
  const raw = (await searchParams).authorization_id;
  const authorizationId = typeof raw === "string" ? raw : null;
  if (!authorizationId) {
    return (
      <Problem>
        This page needs a request from Claude. Start from Claude’s connector
        settings.
      </Problem>
    );
  }

  const { db } = await requireUser();
  const { data, error } =
    await db.auth.oauth.getAuthorizationDetails(authorizationId);
  if (error) {
    console.error("getAuthorizationDetails failed:", error.message);
    return (
      <Problem>
        This request has expired or isn’t valid. Go back to Claude and click
        Connect again.
      </Problem>
    );
  }

  // Already allowed before: Supabase hands back the way home straight away.
  if (!("authorization_id" in data)) redirect(data.redirect_url);

  const trusted = isTrustedRedirect(data.redirect_uri);
  const decide = decideConsent.bind(null, authorizationId);

  return (
    <>
      <h1 className="text-xl font-semibold tracking-tight">
        Allow {data.client.name || "this app"} to use your Tasks?
      </h1>
      <p className="mt-3 text-sm text-muted">
        Signed in as <span className="text-ink">{data.user.email}</span>
      </p>

      {trusted ? (
        <ul className="mt-5 flex list-disc flex-col gap-1.5 pl-5 text-sm">
          <li>See your tasks and projects</li>
          <li>Add tasks, change them, mark them done or not done</li>
          <li>It can’t delete tasks — only you can, in this app</li>
        </ul>
      ) : (
        <p className="mt-5 rounded-lg bg-sienna/10 p-3 text-sm text-overdue">
          This request doesn’t come from Claude (it would send your access to{" "}
          <span className="font-medium break-all">
            {hostOf(data.redirect_uri)}
          </span>
          ), so it can’t be allowed. If you didn’t start it, just deny it.
        </p>
      )}

      <div className="mt-7 flex items-center gap-2">
        {trusted && (
          <form action={decide.bind(null, "approve")}>
            <button type="submit" className={primaryButton}>
              Allow
            </button>
          </form>
        )}
        <form action={decide.bind(null, "deny")}>
          <button type="submit" className={ghostButton}>
            Deny
          </button>
        </form>
      </div>
    </>
  );
}

function Problem({ children }: { children: React.ReactNode }) {
  return (
    <>
      <h1 className="text-xl font-semibold tracking-tight">Connect to Tasks</h1>
      <p className="mt-3 text-sm text-muted">{children}</p>
    </>
  );
}

function hostOf(uri: string): string {
  try {
    return new URL(uri).host;
  } catch {
    return uri;
  }
}
