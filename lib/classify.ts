import { isLocaleSegment } from "./locales";

export type CategoryId =
  | "changelog"
  | "news"
  | "pricing"
  | "docs"
  | "help"
  | "product"
  | "customers"
  | "careers"
  | "security"
  | "status"
  | "events"
  | "legal";

export type TrackedPage = {
  url: string;
  title: string;
  /** ISO date (YYYY-MM-DD or YYYY-MM) read from the URL, when it has one. */
  date?: string;
};

export type Category = {
  id: CategoryId;
  label: string;
  description: string;
  /** Index pages, e.g. /changelog or /blog. */
  hubs: TrackedPage[];
  /** Individual pages under a hub, newest first when dated. */
  entries: TrackedPage[];
};

type Rule = {
  id: CategoryId;
  label: string;
  description: string;
  segments: RegExp;
  hosts?: RegExp;
};

// Order matters: a URL lands in the first category that matches.
const RULES: Rule[] = [
  {
    id: "changelog",
    label: "Changelog & release notes",
    description: "Product updates, releases and what's new",
    segments: /^(changelog|changelogs|release-notes|releasenotes|releases|whats-new|what-s-new|whatsnew|product-updates|updates)$/,
    hosts: /^(changelog|releases|updates)\./,
  },
  {
    id: "news",
    label: "Blog & news",
    description: "Announcements, press and articles",
    segments: /^(blog|blogs|news|newsroom|press|press-releases|announcements|stories|engineering)$/,
    hosts: /^(blog|news|press|engineering)\./,
  },
  {
    id: "pricing",
    label: "Pricing & plans",
    description: "Prices, plans and tiers",
    segments: /^(pricing|plans|price|prices|plans-and-pricing|compare-plans)$/,
  },
  {
    id: "security",
    label: "Security & trust",
    description: "Advisories, trust centre and compliance",
    segments: /^(security|trust|trust-center|advisories|security-advisories|compliance|vulnerability-disclosure)$/,
    hosts: /^(trust|security)\./,
  },
  {
    id: "status",
    label: "Status",
    description: "Uptime and incident pages",
    segments: /^(status|incidents|uptime)$/,
    hosts: /^status\./,
  },
  {
    id: "docs",
    label: "Docs & API",
    description: "Developer docs, API reference and guides",
    segments: /^(docs|documentation|api|api-reference|reference|developers|developer|guides|sdk|sdks)$/,
    hosts: /^(docs|developers?|api|platform|dev)\./,
  },
  {
    id: "help",
    label: "Help & support",
    description: "Help centre, FAQs and support articles",
    segments: /^(help|help-center|helpcenter|support|faq|faqs|knowledge-base|kb)$/,
    hosts: /^(help|support|community)\./,
  },
  {
    id: "product",
    label: "Products & features",
    description: "Product, model and feature pages",
    segments: /^(product|products|features|feature|models|platform|solutions|integrations|enterprise)$/,
  },
  {
    id: "customers",
    label: "Customers & case studies",
    description: "Who uses them and how",
    segments: /^(customers|customer-stories|case-studies|case-study|testimonials|showcase)$/,
  },
  {
    id: "careers",
    label: "Careers",
    description: "Open roles show where they are investing",
    segments: /^(careers|career|jobs|join-us|hiring|open-roles)$/,
    hosts: /^(careers|jobs)\./,
  },
  {
    id: "events",
    label: "Events & research",
    description: "Webinars, events and research papers",
    segments: /^(events|event|webinars|webinar|research|papers|conference)$/,
  },
  {
    id: "legal",
    label: "Legal & policies",
    description: "Terms, privacy and usage policies",
    segments: /^(legal|terms|terms-of-service|tos|privacy|privacy-policy|policies|policy|dpa|subprocessors)$/,
    hosts: /^legal\./,
  },
];

export const CATEGORY_ORDER = RULES.map((r) => ({ id: r.id, label: r.label, description: r.description }));

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

/** Reads a date from the URL path: 2026-11-05, 2026/11/05 or 2026/11. */
export function dateFromPath(path: string): string | undefined {
  const full = path.match(/(20\d{2})[-/_](\d{2})[-/_](\d{2})(?!\d)/);
  if (full) {
    const [, y, m, d] = full;
    if (+m >= 1 && +m <= 12 && +d >= 1 && +d <= 31) return `${y}-${m}-${d}`;
  }
  const month = path.match(/\/(20\d{2})\/(\d{2})(?:\/|$)/);
  if (month && +month[2] >= 1 && +month[2] <= 12) return `${month[1]}-${month[2]}`;

  // Dates written out in slugs: /changelog/april-11th-2025-product-update, /news/march-2026-update
  const lower = path.toLowerCase();
  const words = lower.match(new RegExp(`(${MONTHS.join("|")})[a-z]*[-_](?:(\\d{1,2})(?:st|nd|rd|th)?[-_])?(20\\d{2})(?!\\d)`));
  if (words) {
    const m = String(MONTHS.indexOf(words[1]) + 1).padStart(2, "0");
    const d = words[2] && +words[2] <= 31 ? `-${words[2].padStart(2, "0")}` : "";
    return `${words[3]}-${m}${d}`;
  }
  return undefined;
}

export function titleFromUrl(url: URL): string {
  const segments = url.pathname.split("/").filter(Boolean);
  let slug = segments.at(-1) ?? "";
  try {
    slug = decodeURIComponent(slug);
  } catch {}
  slug = slug
    .replace(/\.(html?|php|aspx?)$/i, "")
    .replace(/^(20\d{2})[-_](\d{2})[-_](\d{2})[-_]?/, "")
    .replace(/[-_]+/g, " ")
    .trim();
  if (!slug) return url.hostname.replace(/^www\./, "") + (segments.length ? `/${segments.join("/")}` : "");
  return slug.charAt(0).toUpperCase() + slug.slice(1);
}

export function normalizeUrl(raw: string): URL | null {
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    url.hash = "";
    url.search = "";
    url.protocol = "https:";
    if (url.pathname.length > 1) url.pathname = url.pathname.replace(/\/+$/, "");
    return url;
  } catch {
    return null;
  }
}

// Files and machine endpoints that are never worth tracking.
const PAGINATION = /\/(page|p)\/\d+$|\/\d{1,3}$/;
const SKIP = /\.(png|jpe?g|gif|svg|webp|ico|pdf|zip|xml|json|txt|css|js|mp4|webm|woff2?)$|\/(wp-json|feed|rss|cdn-cgi|_next|static|assets)(\/|$)/i;

export type Classification = {
  categories: Category[];
  totalUrls: number;
  uncategorized: number;
  hosts: { host: string; count: number }[];
};

export function classify(rawUrls: string[]): Classification {
  // Deduplicate, preferring the unlocalised or English copy of a page.
  const byKey = new Map<string, { url: URL; segments: string[]; rank: number }>();
  for (const raw of rawUrls) {
    const url = normalizeUrl(raw);
    if (!url || SKIP.test(url.pathname) || PAGINATION.test(url.pathname)) continue;
    let rank = 0;
    const segments = url.pathname
      .split("/")
      .filter(Boolean)
      .filter((segment, index) => {
        if (!isLocaleSegment(segment, index)) return true;
        rank = Math.max(rank, segment.toLowerCase().startsWith("en") ? 1 : 2);
        return false;
      });
    const key = `${url.hostname.replace(/^www\./, "")}/${segments.join("/").toLowerCase()}`;
    const existing = byKey.get(key);
    if (!existing || rank < existing.rank) byKey.set(key, { url, segments, rank });
  }

  const buckets = new Map<CategoryId, Category>(
    RULES.map((r) => [r.id, { id: r.id, label: r.label, description: r.description, hubs: [], entries: [] }]),
  );
  const hostCounts = new Map<string, number>();
  let uncategorized = 0;

  for (const { url, segments } of byKey.values()) {
    const host = url.hostname.replace(/^www\./, "");
    hostCounts.set(host, (hostCounts.get(host) ?? 0) + 1);
    const lower = segments.map((s) => s.toLowerCase());

    let placed = false;
    for (const rule of RULES) {
      const segIndex = lower.findIndex((s) => rule.segments.test(s));
      const hostMatch = rule.hosts?.test(host) ?? false;
      if (segIndex === -1 && !hostMatch) continue;

      const page: TrackedPage = { url: url.toString(), title: titleFromUrl(url), date: dateFromPath(url.pathname) };
      const isHub = segIndex !== -1 ? segIndex === lower.length - 1 : lower.length === 0;
      buckets.get(rule.id)![isHub ? "hubs" : "entries"].push(page);
      placed = true;
      break;
    }
    if (!placed) uncategorized += 1;
  }

  for (const category of buckets.values()) {
    category.hubs.sort((a, b) => a.url.length - b.url.length);
    category.entries.sort(
      (a, b) => (b.date ?? "").localeCompare(a.date ?? "") || a.title.localeCompare(b.title),
    );
  }

  return {
    categories: [...buckets.values()].filter((c) => c.hubs.length || c.entries.length),
    totalUrls: byKey.size,
    uncategorized,
    hosts: [...hostCounts.entries()]
      .map(([host, count]) => ({ host, count }))
      .sort((a, b) => b.count - a.count),
  };
}
