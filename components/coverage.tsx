import type { Category, CategoryId, TrackedPage } from "@/lib/classify";

// Categories where individual entries matter; the rest show hubs and a collapsed list.
const ENTRY_FIRST = new Set<CategoryId>(["changelog", "news", "customers", "security", "events"]);

export function formatDate(date?: string) {
  if (!date) return null;
  const [y, m, d] = date.split("-").map(Number);
  const value = new Date(Date.UTC(y, (m ?? 1) - 1, d ?? 1));
  return value.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    ...(d ? { day: "numeric" } : {}),
    timeZone: "UTC",
  });
}

export function pathOf(url: string) {
  try {
    const u = new URL(url);
    return `${u.hostname.replace(/^www\./, "")}${u.pathname === "/" ? "" : u.pathname}`;
  } catch {
    return url;
  }
}

export function countFor(category?: Category) {
  return category ? category.hubs.length + category.entries.length : 0;
}

const PREVIEW = 5;
const MAX_LISTED = 100;

export function CategoryBlock({ category }: { category: Category }) {
  const entryFirst = ENTRY_FIRST.has(category.id);
  const preview = entryFirst ? category.entries.slice(0, PREVIEW) : [];
  const rest = entryFirst ? category.entries.slice(PREVIEW) : category.entries;

  return (
    <div className={`min-w-0 rounded-xl border border-zinc-200 p-4 dark:border-zinc-800 ${category.id === "changelog" ? "md:col-span-2" : ""}`}>
      <div className="flex items-baseline justify-between gap-2">
        <h4 className="font-medium">{category.label}</h4>
        <span className="font-mono text-xs tabular-nums text-zinc-500">{countFor(category)}</span>
      </div>
      <p className="text-xs text-zinc-500">{category.description}</p>

      {category.hubs.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {category.hubs.slice(0, 6).map((hub) => (
            <a
              key={hub.url}
              href={hub.url}
              target="_blank"
              rel="noreferrer"
              className="max-w-full truncate rounded-md border border-zinc-200 px-2 py-1 font-mono text-[11px] hover:border-zinc-400 dark:border-zinc-700"
            >
              {pathOf(hub.url)}
            </a>
          ))}
          {category.hubs.length > 6 && <span className="px-1 py-1 text-[11px] text-zinc-500">+{category.hubs.length - 6} more</span>}
        </div>
      )}

      {preview.length > 0 && <PageList pages={preview} className="mt-3" />}

      {rest.length > 0 && (
        <details className="group mt-2">
          <summary className="cursor-pointer select-none text-xs font-medium text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100">
            {entryFirst ? `Show ${rest.length} more` : `Show ${rest.length} page${rest.length === 1 ? "" : "s"}`}
          </summary>
          <PageList pages={rest.slice(0, MAX_LISTED)} className="mt-2 max-h-72 overflow-y-auto pr-1" />
          {rest.length > MAX_LISTED && <p className="mt-1 text-[11px] text-zinc-500">…and {rest.length - MAX_LISTED} more</p>}
        </details>
      )}
    </div>
  );
}

function PageList({ pages, className = "" }: { pages: TrackedPage[]; className?: string }) {
  const dated = pages.some((page) => page.date);
  return (
    <ul className={`space-y-1 ${className}`}>
      {pages.map((page) => (
        <li key={page.url} className="flex items-baseline gap-3 text-sm">
          {dated && <span className="w-20 shrink-0 font-mono text-[11px] text-zinc-500">{formatDate(page.date) ?? ""}</span>}
          <a href={page.url} target="_blank" rel="noreferrer" title={page.url} className="min-w-0 truncate hover:underline">
            {page.title}
          </a>
        </li>
      ))}
    </ul>
  );
}
