import { defineTool } from "eve/tools";
import { z } from "zod";
import { firstUrl, readPage } from "../lib/competitor-data";

export default defineTool({
  description: "Get a competitor's pricing: finds their pricing page and reads it with Decodo, returning plans and prices as text.",
  inputSchema: z.object({
    competitor: z.string().min(1).max(80).describe("Competitor name, e.g. Descope"),
    domain: z.string().max(100).optional().describe("Their domain if you know it, e.g. descope.com"),
  }),
  async execute({ competitor, domain }) {
    const [{ discoveryFor }, { googleSearch }, { isOwnSite }] = await Promise.all([
      import("../../lib/cached"),
      import("../../lib/decodo"),
      import("../../lib/discover"),
    ]);
    const d = await discoveryFor(competitor.trim(), domain?.trim());
    let source = firstUrl(d.categories, "pricing");
    if (!source) {
      // No pricing page in the map: look for one in search results on their own site.
      const results = await googleSearch(`${d.name} pricing`).catch(() => []);
      source = results.find((r) => {
        try {
          return isOwnSite(new URL(r.link).hostname, d.domain, d.name);
        } catch {
          return false;
        }
      })?.link;
    }
    if (!source) return { note: "no pricing page found", competitor: d.name, domain: d.domain, pricing: null };
    const { markdown, rendered } = await readPage(source, 9000);
    return {
      note: `${markdown.length.toLocaleString("en-US")} chars from ${new URL(source).pathname}`,
      competitor: d.name,
      domain: d.domain,
      source,
      rendered,
      pricing: markdown,
    };
  },
});
