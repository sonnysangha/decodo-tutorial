import { localDev, oauthResource } from "eve/channels/auth";
import { mcpChannel } from "eve/channels/mcp";
import { clerkAuth, clerkIssuer } from "../lib/clerk-auth";

// MCP server at /eve/v1/mcp. Publishes the agent's tools for direct calls: simple competitor tools
// (find_competitors, competitor_pages, competitor_updates, competitor_pricing) plus the raw Decodo
// tools (search, map, scrape, crawl). The agent_* job tools are off to keep the surface simple.
// Clients sign in with Clerk over OAuth; localDev() keeps same-machine use working locally.
export default mcpChannel({
  agent: false,
  tools: true,
  auth: oauthResource([clerkAuth("oauth_token", { challenge: false }), localDev()], {
    issuer: clerkIssuer(),
    // Only /eve/v1/* is routed to the agent on Vercel, so the metadata is served under it.
    metadataPath: "/eve/v1/mcp-oauth-protected-resource",
  }),
});
