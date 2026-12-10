import { defineTool } from "eve/tools";
import { z } from "zod";
import { firstUrl, readPage, section } from "../lib/competitor-data";

export default defineTool({
  description:
    "Get a competitor's latest product updates: reads their changelog or release notes (or blog when there is no changelog) with Decodo and returns the text, plus their newest dated changelog and news pages.",
  inputSchema: z.object({
    competitor: z.string().min(1).max(80).describe("Competitor name, e.g. Logto"),
    domain: z.string().max(100).optional().describe("Their domain if you know it, e.g. logto.io"),
  }),
  async execute({ competitor, domain }) {
    const { discoveryFor } = await import("../../lib/cached");
    const d = await discoveryFor(competitor.trim(), domain?.trim());
    const source = firstUrl(d.categories, "changelog") ?? firstUrl(d.categories, "news");
    if (!source) {
      return { note: "no changelog found", competitor: d.name, domain: d.domain, updates: null, recent: [] };
    }
    const { markdown, rendered } = await readPage(source, 9000);
    const recent = [...(section(d.categories, "changelog", 10)?.latest ?? []), ...(section(d.categories, "news", 10)?.latest ?? [])]
      .filter((p) => p.date)
      .sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""))
      .slice(0, 10);
    return {
      note: `${markdown.length.toLocaleString("en-US")} chars from ${new URL(source).hostname}`,
      competitor: d.name,
      domain: d.domain,
      source,
      rendered,
      updates: markdown,
      recent,
    };
  },
});
