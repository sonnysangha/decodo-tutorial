import { defineTool } from "eve/tools";
import { z } from "zod";

export default defineTool({
  description:
    "Find a company's competitors. Searches the web with Decodo and ranks names by how many independent results mention them.",
  inputSchema: z.object({ company: z.string().min(1).max(80).describe("Company name, e.g. Clerk") }),
  async execute({ company }) {
    const { competitorsFor } = await import("../../lib/cached");
    const result = await competitorsFor(company.trim());
    return {
      note: `${result.candidates.length} competitors`,
      company: result.company,
      competitors: result.candidates.map((c) => ({
        name: c.name,
        mentions: c.mentions,
        sources: c.sources.map((s) => s.link),
      })),
      cached: Boolean(result.cachedAt),
    };
  },
});
