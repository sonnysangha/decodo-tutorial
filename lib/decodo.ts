import "server-only";

const BASE_URL = "https://data.decodo.com/v1";

import type { SearchResult } from "./types";

export type { SearchResult };

export class DecodoError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

function apiKey(): string {
  const key = process.env.DECODO_AUTH_TOKEN;
  if (!key) {
    throw new DecodoError(
      "DECODO_AUTH_TOKEN is not set. Add your Decodo API key to .env.local.",
      500,
    );
  }
  return key;
}

async function post<T>(path: string, body: unknown, timeoutMs = 90_000): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey()}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs),
    cache: "no-store",
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    const reason =
      res.status === 401 || res.status === 403
        ? "Decodo rejected the API key. Check it in the Decodo dashboard."
        : res.status === 429
          ? "Decodo rate limit reached. Try again in a moment."
          : res.status === 400 && path === "/map"
            ? "Decodo can't map this site (it rejected the request)."
            : `Decodo ${path} failed (${res.status}).`;
    const generic = reason.startsWith("Decodo /");
    throw new DecodoError(generic ? `${reason} ${detail.slice(0, 200)}`.trim() : reason, res.status);
  }

  return (await res.json()) as T;
}

type RawSearch = {
  organic?: Array<Partial<SearchResult>>;
  search_results?: Array<Partial<SearchResult>>;
};

/** Web search. Returns organic results with title, link and description. */
export async function search(query: string, page = 1): Promise<SearchResult[]> {
  const data = await post<RawSearch>("/search", { query, page });
  const rows = data.organic ?? data.search_results ?? [];
  return rows
    .filter((r) => r.link && r.title)
    .map((r) => ({
      title: r.title ?? "",
      link: r.link ?? "",
      description: r.description ?? "",
    }));
}

export type MapOptions = {
  limit?: number;
  domainFilter?: "domain" | "subdomain" | "all";
  selectPaths?: string[];
  excludePaths?: string[];
  sitemap?: "include" | "only" | "skip";
};

type RawMap = {
  results?: Array<{ content?: { links?: Array<{ url?: string }> } }>;
};

/** Lists a site's URLs without fetching their content. */
export async function map(url: string, opts: MapOptions = {}): Promise<string[]> {
  const data = await post<RawMap>("/map", {
    url,
    limit: opts.limit ?? 300,
    domain_filter: opts.domainFilter ?? "subdomain",
    sitemap: opts.sitemap ?? "include",
    ...(opts.selectPaths ? { select_paths: opts.selectPaths } : {}),
    ...(opts.excludePaths ? { exclude_paths: opts.excludePaths } : {}),
  });
  const urls = new Set<string>();
  for (const result of data.results ?? []) {
    for (const link of result.content?.links ?? []) {
      if (link.url) urls.add(link.url);
    }
  }
  return [...urls];
}

type RawGoogle = {
  results?: Array<{
    content?: { results?: { results?: { organic?: Array<{ url?: string; title?: string; desc?: string }> } } };
  }>;
};

/**
 * Google search via the parsed `google_search` scraper target. Unlike /search, its links are
 * the real destination URLs, which makes it the better tool for finding a company's own site.
 */
export async function googleSearch(query: string): Promise<SearchResult[]> {
  const data = await post<RawGoogle>("/scrape", { target: "google_search", query, parse: true });
  const rows = data.results?.[0]?.content?.results?.results?.organic ?? [];
  return rows
    .filter((r) => r.url && r.title)
    .map((r) => ({ title: r.title ?? "", link: r.url ?? "", description: r.desc ?? "" }));
}

type RawScrape = { results?: Array<{ content?: unknown; status_code?: number }> };

/** Fetches one page and returns it as Markdown. */
export async function scrape(url: string, opts: { render?: boolean } = {}): Promise<string> {
  const data = await post<RawScrape>("/scrape", {
    target: "universal",
    url,
    markdown: true,
    // Render in a headless browser for pages that build their content with JavaScript.
    ...(opts.render ? { headless: "html" } : {}),
  });
  const content = data.results?.[0]?.content;
  if (typeof content !== "string" || !content.trim()) throw new DecodoError(`Scrape returned no content for ${url}`, 502);
  return content;
}

export type CrawledPage = { url: string; depth: number; content: string };

type RawCrawlStart = { crawl_id?: string };
type RawCrawlStatus = { status?: string; completed?: number; failed?: number };
type RawCrawlPages = {
  url?: Array<{ url?: string; depth?: number; status?: string; content?: string }>;
  next?: string;
};

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { Authorization: `Bearer ${apiKey()}` },
    signal: AbortSignal.timeout(60_000),
    cache: "no-store",
  });
  if (!res.ok) throw new DecodoError(`Decodo ${path.split("?")[0]} failed (${res.status}).`, res.status);
  return (await res.json()) as T;
}

/**
 * Crawls part of a site and returns each page as Markdown. Decodo crawls are async: start one,
 * poll its status, then read the pages.
 */
export async function crawl(
  url: string,
  opts: { limit?: number; maxDepth?: number; selectPaths?: string[]; timeoutMs?: number } = {},
): Promise<CrawledPage[]> {
  const started = await post<RawCrawlStart>("/crawl", {
    url,
    limit: opts.limit ?? 6,
    max_depth: opts.maxDepth ?? 2,
    ...(opts.selectPaths ? { select_paths: opts.selectPaths } : {}),
  });
  const id = started.crawl_id;
  if (!id) throw new DecodoError("Crawl did not return an id.", 502);

  const deadline = Date.now() + (opts.timeoutMs ?? 120_000);
  for (;;) {
    const status = await get<RawCrawlStatus>(`/crawl/${id}/status`);
    if (status.status && status.status !== "pending") break;
    if (Date.now() > deadline) {
      await post(`/crawl/${id}/cancel`, {}).catch(() => {});
      break; // Read whatever was crawled before the deadline.
    }
    await new Promise((r) => setTimeout(r, 3000));
  }

  const pages: CrawledPage[] = [];
  let cursor: string | undefined;
  for (let i = 0; i < 5; i++) {
    const data = await get<RawCrawlPages>(`/crawl/${id}?type=content${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`);
    for (const page of data.url ?? []) {
      if (page.url && typeof page.content === "string" && page.content.trim()) {
        pages.push({ url: page.url, depth: page.depth ?? 0, content: page.content });
      }
    }
    if (!data.next) break;
    cursor = data.next;
  }
  return pages;
}
