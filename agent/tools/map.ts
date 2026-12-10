import { defineTool } from "eve/tools";
import { z } from "zod";

export default defineTool({
  description:
    "List the URLs on a website with Decodo, without fetching their content. Use selectPath to keep only one section, e.g. '^/changelog'.",
  inputSchema: z.object({
    url: z.string().url().describe("Site or section URL to map"),
    selectPath: z.string().optional().describe("Regular expression matched against URL paths, e.g. ^/blog/"),
    limit: z.number().int().min(1).max(300).default(100),
  }),
  async execute({ url, selectPath, limit }) {
    const { map } = await import("@/lib/decodo");
    const urls = await map(url, {
      limit,
      domainFilter: "subdomain",
      ...(selectPath ? { selectPaths: [selectPath] } : {}),
    });
    return { note: `${urls.length} URLs`, count: urls.length, urls: urls.slice(0, 150) };
  },
});
