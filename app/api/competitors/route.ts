import { competitorsFor } from "@/lib/cached";
import { requireUser } from "@/lib/require-user";

export const maxDuration = 60;

export async function POST(request: Request) {
  const user = await requireUser();
  if ("response" in user) return user.response;
  const body = (await request.json().catch(() => ({}))) as { company?: unknown; refresh?: unknown };
  const company = typeof body.company === "string" ? body.company.trim() : "";
  if (!company || company.length > 80) {
    return Response.json({ error: "Enter a company name (up to 80 characters)." }, { status: 400 });
  }
  try {
    return Response.json(await competitorsFor(company, body.refresh === true));
  } catch (err) {
    return Response.json({ error: err instanceof Error ? err.message : "Search failed." }, { status: 502 });
  }
}
