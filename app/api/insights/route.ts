import { createHash } from "node:crypto";
import { getVercelOidcToken } from "@vercel/oidc";
import { Client } from "eve/client";
import { readCache, writeCache } from "@/lib/cache";
import { requireUser } from "@/lib/require-user";
import { isOwnSite } from "@/lib/discover";
import { trustedOrigin } from "@/lib/origin";
import { insightsSchema, type Insights, type InsightsEvent } from "@/lib/insights-schema";
import { readSnapshot, writeSnapshot } from "@/lib/snapshots";
import type { ToolName, TraceStep } from "@/lib/trace";

export const maxDuration = 300;

type Body = {
  refresh?: unknown;
  name?: unknown;
  domain?: unknown;
  pages?: unknown;
};

const STAGE: Record<string, TraceStep["stage"]> = {
  search: "research",
  map: "map",
  crawl: "crawl",
  scrape: "scrape",
};

// Page groups the client may send; anything else is dropped before it reaches the prompt.
const SECTIONS = new Set(["changelog", "pricing", "news", "security", "careers"]);

function sameSite(url: string, domain: string, name: string) {
  try {
    return isOwnSite(new URL(url).hostname.toLowerCase(), domain, name);
  } catch {
    return false;
  }
}

function buildPrompt(name: string, domain: string, pages: Record<string, string[]>, previous?: string) {
  const lines = [
    `Write competitive insights for **${name}** (${domain}).`,
    "",
    "Pages we already discovered with Decodo map, grouped by section (read only what you need):",
  ];
  for (const [section, urls] of Object.entries(pages)) {
    if (urls.length) lines.push(`- ${section}: ${urls.join(", ")}`);
  }
  const changelog = pages.changelog?.[0];
  lines.push(
    "",
    "Plan:",
    changelog
      ? `1. crawl the changelog section starting at ${changelog} (limit 5, selectPath set to that section's path) so you read the newest entries in full.`
      : "1. There is no changelog. Use map on the site to look for one (release notes, updates, what's new); if you find it, crawl it (limit 5).",
    "2. scrape the pricing page.",
    "3. scrape the blog or news index, and open the one or two biggest announcements.",
    "4. If budget is left, search once for outside news (funding, acquisitions, partnerships).",
    "Then return the full insights. Never return placeholder text: if a section has nothing, use an empty list or say 'Not found'.",
  );
  if (previous) {
    lines.push("", "Pricing from our previous snapshot, to compare against for pricing changes:", previous);
  } else {
    lines.push("", "There is no previous pricing snapshot, so only list pricing changes that pages explicitly announce.");
  }
  return lines.join("\n");
}

function isThin(data: Insights | undefined) {
  if (!data) return true;
  const headline = data.headline.trim().toLowerCase();
  const empty = data.newFeatures.length === 0 && data.pricing.plans.length === 0 && data.bigNews.length === 0;
  return headline.length < 25 || /placeholder|lorem|todo|tbd/.test(headline) || empty;
}

export async function POST(request: Request) {
  const user = await requireUser();
  if ("response" in user) return user.response;
  const body = (await request.json().catch(() => ({}))) as Body;
  // The name goes into the prompt, so keep it to plain company-name characters.
  const name = typeof body.name === "string" ? body.name.replace(/[^\p{L}\p{N} .&'+-]/gu, "").trim().slice(0, 60) : "";
  const domain = typeof body.domain === "string" ? body.domain.trim().toLowerCase() : "";
  if (!name || !/^[a-z0-9.-]+\.[a-z]{2,}$/.test(domain)) {
    return Response.json({ error: "Missing competitor name or domain." }, { status: 400 });
  }

  // Only pass along URLs on the competitor's own domain, a few per section.
  const pages: Record<string, string[]> = {};
  if (body.pages && typeof body.pages === "object") {
    for (const [section, urls] of Object.entries(body.pages as Record<string, unknown>)) {
      if (!SECTIONS.has(section) || !Array.isArray(urls)) continue;
      pages[section] = urls
        .filter((u): u is string => typeof u === "string" && sameSite(u, domain, name))
        .slice(0, 8);
    }
  }

  // Cached per user (pricing changes come from each user's own snapshots), keyed on every input
  // that shapes the prompt. The agent's session id is never cached or sent to the browser.
  const sortedPages = Object.fromEntries(Object.entries(pages).sort(([a], [b]) => a.localeCompare(b)));
  const cacheKey = createHash("sha256").update(JSON.stringify({ user: user.userId, name: name.toLowerCase(), domain, pages: sortedPages })).digest("hex");
  // Pricing snapshots feed the prompt too, so each user only compares against their own previous run.
  const snapshotKey = `${user.userId}|${domain}`;

  const encoder = new TextEncoder();
  const line = (event: InsightsEvent) => encoder.encode(`${JSON.stringify(event)}\n`);

  // Same company within the last hour: replay the cached result and its tool-call trace instantly.
  // Chat starts its own per-user session seeded with these insights, so no agent session is shared.
  type Cached = { steps: TraceStep[]; done: Extract<InsightsEvent, { type: "done" }> };
  if (body.refresh !== true) {
    const hit = await readCache<Cached>("insights", cacheKey);
    if (hit) {
      const replay = [
        ...hit.value.steps.map((step) => line({ type: "step", step })),
        line({ ...hit.value.done, cachedAt: hit.at }),
      ];
      return new Response(
        new ReadableStream({
          start(controller) {
            replay.forEach((chunk) => controller.enqueue(chunk));
            controller.close();
          },
        }),
        { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" } },
      );
    }
  }

  const previous = await readSnapshot(snapshotKey);
  let baseUrl: string;
  try {
    baseUrl = trustedOrigin(request);
  } catch (err) {
    return Response.json({ error: (err as Error).message }, { status: 400 });
  }
  const client = new Client({
    baseUrl,
    auth: { vercelOidc: { token: async () => await getVercelOidcToken() } },
    redirect: "manual",
  });

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const latest = new Map<number, TraceStep>();
      const send = (event: InsightsEvent) => {
        if (event.type === "step") latest.set(event.step.id, { ...event.step });
        controller.enqueue(line(event));
      };
      const t0 = Date.now();
      const steps = new Map<string, TraceStep>();
      let nextId = 1;

      try {
        const { session, delivery } = await client.sessions.create<Insights>({
          message: buildPrompt(name, domain, pages, previous ? JSON.stringify(previous.pricing) : undefined),
          outputSchema: insightsSchema,
        });

        const ai: TraceStep = {
          id: nextId++,
          tool: "ai",
          stage: "summarize",
          target: "eve · competitor analyst",
          startMs: 0,
          durationMs: 0,
          ok: true,
          result: "thinking…",
        };
        send({ type: "step", step: ai });

        const follow = async (events: AsyncIterable<{ type: string; data?: unknown }>) => {
          for await (const event of events) {
            if (event.type === "call.requested") {
              const data = event.data as { callId: string; capability?: { name?: string }; input?: Record<string, unknown> };
              const tool = data.capability?.name ?? "tool";
              if (!(tool in STAGE)) continue;
              const input = data.input ?? {};
              const step: TraceStep = {
                id: nextId++,
                tool: tool as ToolName,
                stage: STAGE[tool],
                target: String(input.url ?? input.query ?? tool),
                startMs: Date.now() - t0,
                durationMs: 0,
                ok: true,
                result: "running…",
              };
              steps.set(data.callId, step);
              send({ type: "step", step });
            } else if (event.type === "call.settled") {
              const data = event.data as { callId: string; outcome?: string; output?: { note?: string }; error?: { message?: string } };
              const step = steps.get(data.callId);
              if (!step) continue;
              step.durationMs = Date.now() - t0 - step.startMs;
              step.ok = data.outcome !== "failed" && !data.error;
              step.result = step.ok ? (data.output?.note ?? "done") : (data.error?.message ?? "failed").slice(0, 100);
              send({ type: "step", step });
            }
          }
        };
        await follow(delivery.stream());

        let result = await delivery.result();

        // Occasionally the model returns an empty or placeholder object. Ask the same session once
        // more; it still has every page it read, so this is cheap.
        if (result.status !== "failed" && isThin(result.data)) {
          ai.result = "result was thin, asking again…";
          send({ type: "step", step: ai });
          const retry = await session.send<Insights>(
            "That result was empty or a placeholder. Using the pages you already read (read more if you need to), return the complete insights now: a real headline, the newest features with sources, pricing plans, and news.",
            { outputSchema: insightsSchema },
          );
          await follow(retry.stream());
          result = await retry.result();
        }

        ai.durationMs = Date.now() - t0;
        if (result.status === "failed" || !result.data || isThin(result.data)) {
          ai.ok = false;
          ai.result = result.error?.message ?? "No insights produced";
          send({ type: "step", step: ai });
          send({ type: "error", error: ai.result });
        } else {
          ai.result = `${steps.size} tool calls → insights`;
          send({ type: "step", step: ai });
          await writeSnapshot(snapshotKey, { pricing: result.data.pricing }).catch(() => {});
          const done = {
            type: "done" as const,
            insights: result.data,
            previousSnapshotAt: previous?.at,
          };
          await writeCache("insights", cacheKey, { steps: [...latest.values()], done }).catch(() => {});
          send(done);
        }
      } catch (err) {
        send({ type: "error", error: err instanceof Error ? err.message : "Insights failed." });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" },
  });
}
