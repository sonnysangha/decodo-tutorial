import { defineTool } from "eve/tools";
import { z } from "zod";

export default defineTool({
  description:
    "Read one web page with Decodo and return its main content as cleaned Markdown. If a page comes back empty, as placeholder text, or as 'loading…', call it again with render: true.",
  inputSchema: z.object({
    url: z.string().url().describe("Page to read"),
    render: z.boolean().default(false).describe("Render JavaScript in a headless browser first (slower)"),
  }),
  async execute({ url, render }) {
    const [{ scrape }, { cleanMarkdown }] = await Promise.all([import("@/lib/decodo"), import("@/lib/clean")]);
    const markdown = cleanMarkdown(await scrape(url, { render }), 9000);
    return { note: `${markdown.length.toLocaleString("en-US")} chars${render ? " (rendered)" : ""}`, url, markdown };
  },
});
