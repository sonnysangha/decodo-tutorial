import type { Category, CategoryId, TrackedPage } from "../../lib/classify";

/** Compact view of one page group for tool output. */
export function section(categories: Category[], id: CategoryId, entries = 8) {
  const c = categories.find((cat) => cat.id === id);
  if (!c) return undefined;
  const page = (p: TrackedPage) => ({ title: p.title, url: p.url, ...(p.date ? { date: p.date } : {}) });
  return {
    count: c.hubs.length + c.entries.length,
    main: c.hubs.slice(0, 3).map((p) => p.url),
    latest: c.entries.slice(0, entries).map(page),
  };
}

/** The first page in a group to read: its main index page, else its newest entry. */
export function firstUrl(categories: Category[], id: CategoryId): string | undefined {
  const c = categories.find((cat) => cat.id === id);
  return c?.hubs[0]?.url ?? c?.entries[0]?.url;
}

/** Scrapes a page as cleaned Markdown, rendering JavaScript when the plain fetch comes back thin. */
export async function readPage(url: string, maxChars: number) {
  const [{ scrape }, { cleanMarkdown }] = await Promise.all([import("../../lib/decodo"), import("../../lib/clean")]);
  let markdown = cleanMarkdown(await scrape(url), maxChars);
  let rendered = false;
  if (markdown.length < 1500) {
    markdown = cleanMarkdown(await scrape(url, { render: true }), maxChars);
    rendered = true;
  }
  return { markdown, rendered };
}
