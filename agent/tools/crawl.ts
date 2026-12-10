import { defineTool } from "eve/tools";
import { z } from "zod";

export default defineTool({
  description:
    "Crawl a section of a site with Decodo and return several pages as cleaned Markdown. Slower than scrape; use it for a changelog or blog section when its index page is not enough.",
  inputSchema: z.object({
    url: z.string().url().describe("Section to start from, e.g. https://example.com/changelog"),
    selectPath: z.string().optional().describe("Only crawl paths matching this regular expression, e.g. ^/changelog"),
    limit: z.number().int().min(1).max(8).default(5).describe("Pages to crawl"),
  }),
  async execute({ url, selectPath, limit }) {
    const [{ crawl }, { cleanMarkdown }] = await Promise.all([import("@/lib/decodo"), import("@/lib/clean")]);
    const pages = await crawl(url, {
      limit,
      maxDepth: 2,
      ...(selectPath ? { selectPaths: [selectPath] } : {}),
      timeoutMs: 90_000,
    });
    return {
      note: `${pages.length} pages`,
      pages: pages.map((p) => ({ url: p.url, markdown: cleanMarkdown(p.content, 3500) })),
    };
  },
});
