import { defineTool } from "eve/tools";
import { z } from "zod";
import { section } from "../lib/competitor-data";

export default defineTool({
  description:
    "Find a competitor's official site and the public pages worth tracking (changelog, blog and news, pricing, docs, careers, security, status), using Decodo search and map.",
  inputSchema: z.object({
    competitor: z.string().min(1).max(80).describe("Competitor name, e.g. WorkOS"),
    domain: z.string().max(100).optional().describe("Their domain if you know it, e.g. workos.com"),
  }),
  async execute({ competitor, domain }) {
    const { discoveryFor } = await import("../../lib/cached");
    const d = await discoveryFor(competitor.trim(), domain?.trim());
    const ids = ["changelog", "news", "pricing", "docs", "careers", "security", "status", "customers"] as const;
    return {
      note: `${d.totalUrls} pages on ${d.domain}`,
      competitor: d.name,
      domain: d.domain,
      foundVia: d.foundVia,
      pagesMapped: d.totalUrls,
      sections: Object.fromEntries(ids.map((id) => [id, section(d.categories, id)]).filter(([, v]) => v)),
      cached: Boolean(d.cachedAt),
    };
  },
});
