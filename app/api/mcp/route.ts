import { createMcpHandler, withMcpAuth } from "mcp-handler";
import { z } from "zod";
import { verifyAccessToken } from "@/lib/mcp/auth";
import { createTokenClient } from "@/lib/supabase/token";
import { countOpenTasks } from "@/lib/tasks";

/**
 * The Claude connector (SPEC §4), at /api/mcp.
 *
 * Every request must carry a pass from the Supabase sign-in flow; without one
 * the answer is 401 with directions to the sign-in metadata, which is how
 * Claude knows to start "Allow access?". With one, the tools use a database
 * client acting as that user, so Row Level Security applies exactly as in
 * the web app.
 *
 * Rule: there is deliberately NO delete tool. Duet can add, change, complete
 * and reopen tasks, but deleting is only possible in the web app.
 *
 * Step 1 (sign-in test): a single read-only tool.
 */
const handler = createMcpHandler(
  (server) => {
    server.registerTool(
      "check_connection",
      {
        title: "Check connection",
        description:
          "Checks that the Tasks connector is signed in. Returns how many open tasks there are. Read-only.",
        inputSchema: z.object({}),
        annotations: { readOnlyHint: true },
      },
      async (_args, ctx) => {
        const token = ctx.http?.authInfo?.token;
        if (!token) throw new Error("Not signed in.");
        const open = await countOpenTasks(createTokenClient(token));
        return {
          content: [
            {
              type: "text",
              text: `Connected to Tasks. You have ${open} open task${open === 1 ? "" : "s"}.`,
            },
          ],
        };
      },
    );
  },
  { serverInfo: { name: "tasks", version: "0.1.0" } },
);

const authHandler = withMcpAuth(
  handler,
  (_req, bearerToken) => verifyAccessToken(bearerToken),
  {
    required: true,
    // Claude reads this to find where to sign in (see the route below).
    resourceMetadataPath: "/.well-known/oauth-protected-resource/api/mcp",
  },
);

export { authHandler as GET, authHandler as POST, authHandler as DELETE };
