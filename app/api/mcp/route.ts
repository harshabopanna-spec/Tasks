import { createMcpHandler, withMcpAuth } from "mcp-handler";
import { verifyAccessToken } from "@/lib/mcp/auth";
import { registerTaskTools } from "@/lib/mcp/tools";

/**
 * The Claude connector (SPEC §4), at /api/mcp.
 *
 * Every request must carry a pass from the Supabase sign-in flow; without one
 * the answer is 401 with directions to the sign-in metadata, which is how
 * Claude knows to start "Allow access?". With one, the tools use a database
 * client acting as that user, so Row Level Security applies exactly as in
 * the web app.
 *
 * Tools: lib/mcp/tools.ts. Rule: there is deliberately NO delete tool. Duet
 * can add, change, complete and reopen tasks; deleting is web-app only.
 */
const handler = createMcpHandler(registerTaskTools, {
  serverInfo: { name: "tasks", version: "1.0.0" },
});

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
