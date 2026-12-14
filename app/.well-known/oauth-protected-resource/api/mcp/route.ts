import {
  metadataCorsOptionsRequestHandler,
  protectedResourceHandler,
} from "mcp-handler";
import { AUTH_ISSUER } from "@/lib/mcp/auth";

/**
 * Tells Claude that /api/mcp is protected and that Supabase Auth hands out
 * the passes (RFC 9728). The "resource" it reports is
 * https://<this site>/api/mcp, matching the connector URL exactly.
 */
const handler = protectedResourceHandler({ authServerUrls: [AUTH_ISSUER] });
const options = metadataCorsOptionsRequestHandler();

export { handler as GET, options as OPTIONS };
