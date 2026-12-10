import "server-only";
import { classify, type Classification } from "./classify";
import { extractCompetitors, type CompetitorCandidate } from "./competitors";
import { googleSearch, map, search } from "./decodo";
import { NON_ENGLISH_LOCALE_PATHS as NON_ENGLISH_LOCALES } from "./locales";
import { Trace } from "./trace";
import type { SearchResult } from "./types";

// Sites that show up in search results but are never a company's own site.
const NOT_OFFICIAL = new RegExp(
  `(^|\\.)(${[
    "wikipedia.org", "wikiwand.com", "britannica.com", "linkedin.com", "reddit.com", "facebook.com", "youtube.com",
    "x.com", "twitter.com", "instagram.com", "tiktok.com", "threads.net", "crunchbase.com", "g2.com", "capterra.com",
    "trustradius.com", "getapp.com", "producthunt.com", "medium.com", "substack.com", "forbes.com", "techcrunch.com",
    "cnbc.com", "bloomberg.com", "reuters.com", "nytimes.com", "theverge.com", "wired.com", "zdnet.com", "cnet.com",
    "pcmag.com", "techradar.com", "venturebeat.com", "axios.com", "wsj.com", "ft.com", "businessinsider.com",
    "investopedia.com", "yahoo.com", "bing.com", "amazon.com", "zapier.com", "alternativeto.net", "similarweb.com",
    "semrush.com", "statista.com", "gartner.com", "apps.apple.com", "play.google.com", "apps.microsoft.com",
    "github.com", "huggingface.co", "npmjs.com", "pypi.org", "quora.com", "tracxn.com", "cbinsights.com",
    "pitchbook.com", "wellfound.com", "ycombinator.com", "glassdoor.com", "indeed.com", "trustpilot.com",
    "support.google.com", "about.google", "g.google",
  ]
    .map((d) => d.replace(/\./g, "\\."))
    .join("|")})$`,
  "i",
);

// Paths worth tracking, used for a second map scoped to just these sections.
const INTERESTING_PATHS =
  "/(changelog|release-notes|releases|whats-new|product-updates|updates|blog|news|newsroom|press|pricing|plans|careers|jobs|security|trust|customers|case-studies|events|research)(/|$)";

const SUBDOMAINS_WORTH_MAPPING = /^(docs|developers?|blog|news|changelog|releases|updates|status|trust|security|careers|jobs)\./;

function compact(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

/** example.co.uk -> example.co.uk, docs.example.com -> example.com */
export function rootDomain(host: string): string {
  const labels = host.toLowerCase().replace(/^www\./, "").split(".");
  if (labels.length <= 2) return labels.join(".");
  const tld = labels.at(-1)!;
  const sld = labels.at(-2)!;
  const take = tld.length === 2 && sld.length <= 3 && ["co", "com", "org", "net", "ac", "gov"].includes(sld) ? 3 : 2;
  return labels.slice(-take).join(".");
}

/** True for hosts on the company's own domain, or named after it (e.g. gemini.google for Google). */
export function isOwnSite(host: string, domain: string, name: string): boolean {
  const key = compact(name);
  return !NOT_OFFICIAL.test(host) && (rootDomain(host) === domain || (key.length >= 3 && compact(host).includes(key)));
}

function directHost(link: string): string | null {
  try {
    const url = new URL(link);
    // Decodo sometimes returns Google redirect links whose target is encoded; skip those.
    if (/(^|\.)google\.[a-z.]+$/.test(url.hostname) && /^\/(goto|url)\b/.test(url.pathname)) return null;
    return url.hostname.toLowerCase();
  } catch {
    return null;
  }
}

/** Accepts "mistral.ai", "https://mistral.ai/news" or a bare name and returns a domain if it is one. */
export function parseDomainInput(value: string): string | null {
  const trimmed = value.trim();
  if (!/\.[a-z]{2,}(\/|$)/i.test(trimmed) || /\s/.test(trimmed)) return null;
  try {
    const url = new URL(/^https?:\/\//.test(trimmed) ? trimmed : `https://${trimmed}`);
    return rootDomain(url.hostname);
  } catch {
    return null;
  }
}

export type FindCompetitorsResult = {
  company: string;
  queries: string[];
  candidates: CompetitorCandidate[];
};

export async function findCompetitors(company: string, trace = new Trace()): Promise<FindCompetitorsResult> {
  const queries = [`${company} competitors`, `${company} alternatives`];
  const settled = await Promise.allSettled(
    queries.map((q) => trace.run("search", "competitors", q, () => search(q), (r) => `${r.length} results`)),
  );
  const results: SearchResult[] = settled.flatMap((s) => (s.status === "fulfilled" ? s.value : []));
  if (results.length === 0) {
    const firstError = settled.find((s) => s.status === "rejected") as PromiseRejectedResult | undefined;
    throw firstError?.reason ?? new Error("Search returned no results.");
  }
  return { company, queries, candidates: extractCompetitors(company, results) };
}

type DomainCandidate = { domain: string; evidence: string; confident: boolean };

/**
 * Finds a competitor's own website. Runs two searches and ranks domains whose name matches the
 * competitor first; other domains are kept as low-confidence fallbacks.
 */
export async function resolveDomains(name: string, trace = new Trace()): Promise<DomainCandidate[]> {
  // google_search returns real destination links; /search sometimes hides them behind redirects.
  const officialQuery = `${name} official website`;
  const settled = await Promise.allSettled([
    trace.run("google_search", "site", name, () => googleSearch(name), (r) => `${r.length} results`),
    trace.run("search", "site", officialQuery, () => search(officialQuery), (r) => `${r.length} results`),
  ]);
  const results = settled.flatMap((s) => (s.status === "fulfilled" ? s.value : []));
  if (results.length === 0 && settled[0].status === "rejected") throw settled[0].reason;

  const key = compact(name);
  const firstWord = compact(name.split(/\s+/)[0]);
  const matched: DomainCandidate[] = [];
  const others: DomainCandidate[] = [];
  const seen = new Set<string>();

  for (const result of results) {
    const host = directHost(result.link);
    if (!host || NOT_OFFICIAL.test(host)) continue;
    const domain = rootDomain(host);
    if (seen.has(domain)) continue;
    seen.add(domain);
    const label = compact(domain.split(".")[0]);
    const nameMatch =
      label === key ||
      (label.length >= 3 && (label.includes(key) || key.includes(label))) ||
      (firstWord.length >= 3 && label.includes(firstWord));
    (nameMatch ? matched : others).push({ domain, evidence: result.link, confident: nameMatch });
  }
  return [...matched, ...others].slice(0, 3);
}

export type DiscoverResult = Classification & {
  name: string;
  domain: string;
  domainEvidence?: string;
  /** False when no search result's domain matched the competitor's name. */
  domainConfident: boolean;
  mapsRun: { url: string; found: number; error?: string }[];
  changelogHits: { title: string; link: string }[];
  /** "search" when the site refused mapping and pages were found through search results instead. */
  foundVia: "map" | "search";
};

/**
 * Maps a competitor's site to find trackable public pages.
 * 1. Map the root domain (including subdomains).
 * 2. Search for "<name> changelog" to catch release notes the map missed.
 * 3. Map useful subdomains and changelog hubs that the first pass only touched.
 * 4. Group every URL into categories of interest.
 */
export async function discoverPages(name: string, domainInput?: string, trace = new Trace()): Promise<DiscoverResult> {
  const given = domainInput ? parseDomainInput(domainInput) : null;
  const candidates: DomainCandidate[] = given
    ? [{ domain: given, evidence: "", confident: true }]
    : await resolveDomains(name, trace);
  if (candidates.length === 0) {
    throw new Error(`Could not find an official website for ${name}. Add it again with its domain.`);
  }

  const mapsRun: DiscoverResult["mapsRun"] = [];
  const allUrls = new Set<string>();

  const runMap = async (url: string, opts: Parameters<typeof map>[1]) => {
    try {
      const scope = opts?.selectPaths ? " (scoped)" : "";
      const urls = await trace.run("map", "map", `${url}${scope}`, () => map(url, opts), (r) => `${r.length} URLs`);
      urls.forEach((u) => allUrls.add(u));
      mapsRun.push({ url, found: urls.length });
      return urls;
    } catch (err) {
      mapsRun.push({ url, found: 0, error: err instanceof Error ? err.message : String(err) });
      return [];
    }
  };

  const changelogQuery = `${name} changelog release notes`;
  const changelogSearch = trace
    .run("search", "site", changelogQuery, () => search(changelogQuery), (r) => `${r.length} results`)
    .catch(() => [] as SearchResult[]);

  // Map the best candidate; if it can't be mapped, fall back to the next one.
  let chosen = candidates[0];
  let rootUrls: string[] = [];
  for (const candidate of candidates.slice(0, 2)) {
    chosen = candidate;
    // Two maps in parallel: a broad one, and one scoped to the sections worth tracking so big
    // help centres or doc sites can't crowd them out.
    const [broad, scoped] = await Promise.all([
      runMap(`https://${candidate.domain}`, {
        limit: 500,
        domainFilter: "subdomain",
        excludePaths: [NON_ENGLISH_LOCALES],
      }),
      runMap(`https://${candidate.domain}`, {
        limit: 500,
        domainFilter: "subdomain",
        selectPaths: [INTERESTING_PATHS],
        excludePaths: [NON_ENGLISH_LOCALES],
      }),
    ]);
    rootUrls = [...broad, ...scoped];
    if (rootUrls.length > 0) break;
  }
  let domain = chosen.domain;
  const changelogResults = await changelogSearch;

  // Changelog pages found by search that live on the competitor's own domain.
  const changelogHits = changelogResults
    .filter((r) => {
      const host = directHost(r.link);
      return host && rootDomain(host) === domain;
    })
    .slice(0, 5)
    .map((r) => ({ title: r.title, link: r.link }));

  const followUps = new Map<string, Parameters<typeof map>[1]>();

  // Map changelog hubs directly, scoped to their path, so every entry is listed.
  for (const hit of changelogHits.slice(0, 2)) {
    const url = new URL(hit.link);
    const segments = url.pathname.split("/").filter(Boolean);
    const hubIndex = segments.findIndex((s) => /changelog|release|whats-new|updates/i.test(s));
    if (hubIndex === -1) continue;
    const hubPath = `/${segments.slice(0, hubIndex + 1).join("/")}`;
    followUps.set(`https://${url.hostname}${hubPath}`, {
      limit: 200,
      domainFilter: "domain",
      excludePaths: [NON_ENGLISH_LOCALES],
      selectPaths: [`^${hubPath.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`],
    });
  }

  // Map subdomains such as docs.* or blog.* that the root map barely touched.
  const hostCounts = new Map<string, number>();
  for (const u of rootUrls) {
    try {
      const host = new URL(u).hostname.toLowerCase();
      hostCounts.set(host, (hostCounts.get(host) ?? 0) + 1);
    } catch {}
  }
  const thinSubdomains = [...hostCounts.entries()]
    .filter(([host, count]) => SUBDOMAINS_WORTH_MAPPING.test(host) && count < 10)
    .map(([host]) => host)
    .slice(0, 3);
  for (const host of thinSubdomains) {
    const key = `https://${host}`;
    if (![...followUps.keys()].some((k) => k.startsWith(key))) {
      followUps.set(key, { limit: 150, domainFilter: "domain", excludePaths: [NON_ENGLISH_LOCALES] });
    }
  }

  await Promise.all([...followUps].map(([url, opts]) => runMap(url, opts)));
  changelogHits.forEach((h) => allUrls.add(h.link));

  // Some sites (google.com, for example) refuse mapping. Fall back to search: look for the pages
  // worth tracking and keep links on the company's own sites (e.g. blog.google for Google).
  let foundVia: DiscoverResult["foundVia"] = "map";
  if (rootUrls.length === 0) {
    foundVia = "search";
    chosen = candidates[0];
    domain = chosen.domain;
    const queries = [`${name} release notes`, `${name} pricing`, `${name} blog announcements`, `${name} careers`];
    const results = await Promise.all(
      queries.map((q) =>
        trace
          .run("google_search", "map", q, () => googleSearch(q), (r) => `${r.length} results`)
          .catch(() => [] as SearchResult[]),
      ),
    );
    for (const result of [...results.flat(), ...changelogResults]) {
      const host = directHost(result.link);
      if (host && isOwnSite(host, domain, name)) allUrls.add(result.link);
    }
  }

  if (allUrls.size === 0) {
    const reason = mapsRun.find((m) => m.error)?.error;
    throw new Error(reason ?? `Map found no pages on ${domain}.`);
  }

  return {
    name,
    domain,
    domainEvidence: chosen.evidence || undefined,
    domainConfident: chosen.confident,
    mapsRun,
    changelogHits,
    foundVia,
    ...classify([...allUrls]),
  };
}
