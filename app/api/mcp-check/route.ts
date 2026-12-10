// Checks the MCP server the way an MCP client (Claude Code, Cursor) would: initialize, then tools/list.
// Browsers can't call the MCP endpoint directly because it rejects requests that carry an Origin header.
import { trustedOrigin } from "@/lib/origin";

export const maxDuration = 30;

const HEADERS = { "Content-Type": "application/json", Accept: "application/json, text/event-stream" };

async function readRpc(res: Response) {
  const text = await res.text();
  const data = text.includes("data:")
    ? text
        .split("\n")
        .filter((l) => l.startsWith("data:"))
        .map((l) => l.slice(5).trim())
        .at(-1)
    : text;
  return JSON.parse(data ?? "{}") as { result?: { tools?: { name: string }[] }; error?: { message?: string } };
}

export async function POST(request: Request) {
  let endpoint: string;
  try {
    endpoint = `${trustedOrigin(request)}/eve/v1/mcp`;
  } catch (err) {
    return Response.json({ ok: false, error: (err as Error).message }, { status: 400 });
  }
  try {
    const init = await fetch(endpoint, {
      method: "POST",
      headers: HEADERS,
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "initialize",
        params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "connect-check", version: "1" } },
      }),
      signal: AbortSignal.timeout(15_000),
    });
    // In production the server asks for a Clerk OAuth token: that's the expected, healthy answer.
    if (init.status === 401) {
      const challenge = init.headers.get("www-authenticate") ?? "";
      const metadata = challenge.match(/resource_metadata="([^"]+)"/)?.[1];
      if (metadata) return Response.json({ ok: true, oauth: true, metadata });
    }
    if (!init.ok) return Response.json({ ok: false, error: `MCP server answered ${init.status}` });
    const session = init.headers.get("mcp-session-id");
    await readRpc(init);

    const list = await fetch(endpoint, {
      method: "POST",
      headers: { ...HEADERS, ...(session ? { "mcp-session-id": session } : {}) },
      body: JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list" }),
      signal: AbortSignal.timeout(15_000),
    });
    const body = await readRpc(list);
    if (body.error) return Response.json({ ok: false, error: body.error.message ?? "tools/list failed" });
    return Response.json({ ok: true, tools: (body.result?.tools ?? []).map((t) => t.name) });
  } catch (err) {
    return Response.json({ ok: false, error: err instanceof Error ? err.message : "Connection failed" });
  }
}
