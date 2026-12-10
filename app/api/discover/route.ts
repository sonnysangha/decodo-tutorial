import { discoveryFor } from "@/lib/cached";
import { requireUser } from "@/lib/require-user";

export const maxDuration = 120;

export async function POST(request: Request) {
  const user = await requireUser();
  if ("response" in user) return user.response;
  const body = (await request.json().catch(() => ({}))) as { name?: unknown; domain?: unknown; refresh?: unknown };
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const domain = typeof body.domain === "string" ? body.domain.trim() : undefined;
  if (!name || name.length > 80) {
    return Response.json({ error: "Missing competitor name." }, { status: 400 });
  }
  try {
    return Response.json(await discoveryFor(name, domain || undefined, body.refresh === true));
  } catch (err) {
    return Response.json({ error: err instanceof Error ? err.message : "Discovery failed." }, { status: 502 });
  }
}
