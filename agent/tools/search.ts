import { defineTool } from "eve/tools";
import { z } from "zod";

export default defineTool({
  description: "Search the web with Decodo. Returns ranked results with title, link and description.",
  inputSchema: z.object({ query: z.string().min(2).describe("Search query") }),
  async execute({ query }) {
    const { search } = await import("@/lib/decodo");
    const results = (await search(query)).slice(0, 10);
    return { note: `${results.length} results`, results };
  },
});
