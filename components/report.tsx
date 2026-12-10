"use client";

import { useRef } from "react";
import type { CategoryId } from "@/lib/classify";
import type { Insights } from "@/lib/insights-schema";
import type { TraceStep } from "@/lib/trace";
import type { Discovery, InsightsState } from "@/lib/tracker-types";
import { CategoryBlock, countFor, pathOf } from "./coverage";
import type { Blip } from "./radar";
import { ReportStrip, StatusMark, type CompanyStatus } from "./report-strip";
import { FOCUS, SURFACE } from "./shell";
import { ToolDiagram } from "./tool-diagram";

// Categorical company colours. No rose, red, pink or fuchsia: magenta means "selected" on the radar and red
// means "failed", so company dots stay in blues, teals, greens, amber and slate. (violet-* is the theme's blue.)
export const PALETTE = [
  "bg-violet-600",
  "bg-sky-500",
  "bg-emerald-500",
  "bg-amber-500",
  "bg-teal-700",
  "bg-zinc-500",
  "bg-lime-600",
  "bg-violet-300",
];

/** The user's own company: navy ink, the same as the radar's centre, never a competitor colour. */
export const HOME_COLOR = "bg-zinc-900";

/** Colour for a company in the report, the strip and the chat: navy for the home company, palette for rivals. */
export function companyColor(name: string, names: string[], home?: string | null): string {
  if (home && name === home) return HOME_COLOR;
  const rivals = names.filter((n) => n !== home);
  return PALETTE[Math.max(0, rivals.indexOf(name)) % PALETTE.length];
}

const NEWS_BADGE: Record<Insights["bigNews"][number]["kind"], string> = {
  funding: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
  acquisition: "bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300",
  partnership: "bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300",
  launch: "bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-300",
  leadership: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  security: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300",
  other: "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
};

const COVERAGE_COLUMNS: { id: CategoryId; short: string }[] = [
  { id: "changelog", short: "Changelog" },
  { id: "news", short: "News" },
  { id: "pricing", short: "Pricing" },
  { id: "docs", short: "Docs" },
  { id: "careers", short: "Careers" },
  { id: "security", short: "Security" },
];

/** Turns dates as written ("Nov 16-18, 2026", "August 2025") into a sortable timestamp. */
function sortableDate(date?: string): number {
  if (!date) return 0;
  const cleaned = date.replace(/(\d{1,2})\s*[-–]\s*\d{1,2}/, "$1").replace(/(\d)(st|nd|rd|th)\b/, "$1");
  const parsed = Date.parse(cleaned) || Date.parse(`1 ${cleaned}`);
  return Number.isNaN(parsed) ? 0 : parsed;
}

/** Only http(s) links are rendered: source URLs come from the model, which reads untrusted pages. */
export function safeHref(url?: string): string | undefined {
  try {
    const parsed = new URL(url ?? "");
    return parsed.protocol === "http:" || parsed.protocol === "https:" ? parsed.href : undefined;
  } catch {
    return undefined;
  }
}

/** A report column: heading, then a list that scrolls inside the column from lg up instead of growing the page. */
function Column({ title, count, className = "", children }: { title: string; count?: number; className?: string; children: React.ReactNode }) {
  return (
    <section className={`flex min-w-0 flex-col p-5 sm:p-6 lg:p-7 ${className}`}>
      <Heading title={title} count={count} />
      <div className="mt-4 -mr-3 pr-3 [scrollbar-width:thin] lg:max-h-[30rem] lg:overflow-y-auto lg:pb-8 lg:[mask-image:linear-gradient(to_bottom,black_calc(100%-3rem),transparent)]">
        {children}
      </div>
    </section>
  );
}

/** One feature or news item: who and when on one line, the title (linking to its source), a two-line summary. */
function Item({
  company,
  badge,
  date,
  title,
  summary,
  url,
}: {
  company: React.ReactNode;
  badge?: React.ReactNode;
  date?: string;
  title: string;
  summary: string;
  url?: string;
}) {
  const href = safeHref(url);
  return (
    <li className="border-t border-zinc-100 py-3 first:border-t-0 first:pt-0 dark:border-zinc-800">
      <div className="flex min-w-0 items-center gap-2">
        {company}
        {badge}
        {date && <span className="ml-auto shrink-0 text-xs text-zinc-500 tabular-nums">{date}</span>}
      </div>
      <p className="mt-1 text-sm font-medium">
        {href ? (
          <a href={href} target="_blank" rel="noreferrer" title={pathOf(href)} className={`rounded hover:underline ${FOCUS}`}>
            {title}
          </a>
        ) : (
          title
        )}
      </p>
      <p className="mt-0.5 line-clamp-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400" title={summary}>
        {summary}
      </p>
    </li>
  );
}

function Company({ name, color, home = false }: { name: string; color: string; home?: boolean }) {
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-zinc-800 dark:text-zinc-200">
      <span className={`size-2 rounded-full ${color}`} aria-hidden="true" />
      {name}
      {home && <YouTag />}
    </span>
  );
}

function YouTag() {
  return (
    <span className="rounded-full bg-zinc-900 px-1.5 py-px text-[10px] leading-4 font-semibold tracking-wide text-white uppercase">
      You
    </span>
  );
}

function Section({ title, count, children }: { title: string; count?: number; children: React.ReactNode }) {
  return (
    <section className={`${SURFACE} p-5 sm:p-6 lg:p-7`}>
      <Heading title={title} count={count} />
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Heading({ title, count }: { title: string; count?: number }) {
  return (
    <h3 className="flex items-baseline gap-2 text-lg font-semibold tracking-tight">
      {title}
      {count !== undefined && <span className="font-sans text-sm font-medium text-zinc-500 tabular-nums">{count}</span>}
    </h3>
  );
}

/** Where a company is in the pipeline: mapping its site, reading pages, ready, or failed. */
export function statusOf(d: Discovery, i?: InsightsState): CompanyStatus {
  if (d.status === "error" || i?.status === "error") return "error";
  if (d.status === "loading") return "mapping";
  if (!i || i.status === "running") return "reading";
  return "done";
}

// Plans shown per company before "filter to see all".
const PLAN_PREVIEW = 8;

function Empty({ text }: { text: string }) {
  return <p className="text-sm text-zinc-500">{text}</p>;
}

export function Report({
  company,
  home = null,
  blips = [],
  discoveries,
  insights,
  competitorTrace,
  filter,
  onFilter: setFilter,
  onRetryDiscovery,
  onRerunInsights,
  onChangeCompany,
  onChangeSelection,
  toolbar,
  coverageOpen = false,
}: {
  /** The company whose rivals these are. */
  company: string;
  /** The user's own company when it was analysed alongside the rivals (a key of discoveries). */
  home?: string | null;
  /** Contacts for the small scope in the report strip. */
  blips?: Blip[];
  discoveries: Record<string, Discovery>;
  insights: Record<string, InsightsState>;
  competitorTrace: TraceStep[];
  filter: string | null;
  onFilter: (name: string | null) => void;
  onRetryDiscovery: (name: string) => void;
  onRerunInsights: (name: string) => void;
  onChangeCompany?: () => void;
  onChangeSelection?: () => void;
  /** Run-level controls shown beside the report title, e.g. cache refresh and the tool tally. */
  toolbar?: React.ReactNode;
  /** Initial state of the coverage disclosure. */
  coverageOpen?: boolean;
}) {
  const topRef = useRef<HTMLDivElement>(null);
  const keys = Object.keys(discoveries);
  // The home company always leads: first chip, first headline, first pricing row.
  const homeName = home && keys.includes(home) ? home : null;
  const names = homeName ? [homeName, ...keys.filter((n) => n !== homeName)] : keys;
  const color = (name: string) => companyColor(name, names, homeName);
  const isHome = (name: string) => name === homeName;
  const shown = filter && names.includes(filter) ? [filter] : names;
  const statuses = Object.fromEntries(names.map((name) => [name, statusOf(discoveries[name], insights[name])]));
  const readyCount = names.filter((name) => statuses[name] === "done").length;
  const failedCount = names.filter((name) => statuses[name] === "error").length;
  const pendingCount = names.length - readyCount - failedCount;

  const ready = shown.flatMap((name) => {
    const data = insights[name]?.insights;
    return data ? [{ name, data, state: insights[name] }] : [];
  });

  const features = ready
    .flatMap(({ name, data }) => data.newFeatures.map((f) => ({ ...f, company: name })))
    .sort((a, b) => sortableDate(b.date) - sortableDate(a.date));
  const news = ready
    .flatMap(({ name, data }) => data.bigNews.map((n) => ({ ...n, company: name })))
    .sort((a, b) => sortableDate(b.date) - sortableDate(a.date));
  const watch = ready.flatMap(({ name, data }) => data.watchItems.map((w) => ({ text: w, company: name })));
  const pricingChanges = ready.reduce((n, r) => n + r.data.pricing.changes.length, 0);


  const steps = shown.flatMap((name, i) => {
    const d = discoveries[name];
    const discovery = d.status === "done" ? d.data.trace : [];
    const end = Math.max(0, ...discovery.map((s) => s.startMs + s.durationMs));
    // Give each company's steps unique ids and run them after its own discovery on the timeline.
    return [
      ...discovery.map((s) => ({ ...s, id: s.id + i * 100_000 })),
      ...(insights[name]?.steps ?? []).map((s) => ({ ...s, id: s.id + i * 100_000 + 50_000, startMs: s.startMs + end })),
    ];
  });
  const allSteps = [...competitorTrace, ...steps];

  const progress =
    pendingCount === 0
      ? `${readyCount} of ${names.length} ready${failedCount ? `, ${failedCount} failed` : ""}. Pick a company to focus the report and the chat.`
      : `${readyCount} of ${names.length} ready${failedCount ? `, ${failedCount} failed` : ""}. The rest fill in as the eve agent finishes reading.`;

  /** A filter picked from the docked strip: bring the top of the (now different) report, strip included, into view.
   * The scroll margin is the header bar (h-14 / sm:h-16) plus 16px, so nothing above the strip peeks under the bar. */
  function dockFilter(name: string | null) {
    setFilter(name);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    requestAnimationFrame(() => topRef.current?.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" }));
  }

  return (
    <div ref={topRef} data-report className="scroll-mt-18 space-y-6 sm:scroll-mt-20">
      {/* Scope, company and filter with live status, in one strip */}
      <ReportStrip
        company={company}
        blips={blips}
        scanning={pendingCount > 0}
        companies={names.map((name) => ({ name, color: color(name), status: statuses[name], home: isHome(name) }))}
        filter={filter}
        onFilter={setFilter}
        onDockFilter={dockFilter}
        onChangeCompany={onChangeCompany}
        onChangeSelection={onChangeSelection}
      />

      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 pt-4">
        <div className="min-w-0">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            {filter ? `What ${filter} shipped` : homeName ? `What ${company} and its rivals shipped` : `What ${company}’s rivals shipped`}
          </h2>
          <p className="mt-2 max-w-[70ch] text-zinc-600">{progress}</p>
        </div>
        {toolbar && <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-zinc-500">{toolbar}</div>}
      </div>

      {/* Failures, with retry */}
      {shown.map((name) => {
        const d = discoveries[name];
        const i = insights[name];
        if (d.status === "error")
          return (
            <Problem key={name} name={name} message={d.error} action="Retry discovery" onAction={() => onRetryDiscovery(name)} />
          );
        if (i?.status === "error")
          return (
            <Problem key={name} name={name} message={i.error ?? "Insights failed."} action="Retry insights" onAction={() => onRerunInsights(name)} />
          );
        return null;
      })}

      {/* One sheet: headlines, then features beside news */}
      <article className={`${SURFACE} overflow-hidden`}>
        <section className="p-5 sm:p-6 lg:p-7">
          <Heading title={filter ? `${filter} in one line` : "Headlines"} />
          <ul
            className={`mt-4 grid grid-cols-[minmax(0,1fr)] gap-x-10 gap-y-4 border-t border-zinc-200 pt-5 ${
              shown.length > 1 ? "md:grid-cols-2 xl:grid-cols-3 3xl:grid-cols-4" : ""
            }`}
          >
            {shown.map((name) => {
              const data = insights[name]?.insights;
              const d = discoveries[name];
              return (
                <li key={name} className="flex min-w-0 gap-3">
                  <span className="mt-[7px] flex shrink-0">
                    <StatusMark status={statuses[name]} color={color(name)} />
                  </span>
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <span className="font-semibold">{name}</span>
                      {isHome(name) && <YouTag />}
                      {d.status === "done" && <span className="font-mono text-[11px] text-zinc-500">{d.data.domain}</span>}
                      {d.status === "done" && d.data.foundVia === "search" && (
                        <span
                          className="text-[11px] text-amber-700 dark:text-amber-400"
                          title="This site refuses mapping, so its pages were found through search results."
                        >
                          found via search
                        </span>
                      )}
                    </p>
                    {data ? (
                      <p className="mt-1 line-clamp-2 max-w-[68ch] text-sm leading-relaxed text-zinc-800" title={data.headline}>
                        {data.headline}
                      </p>
                    ) : statuses[name] === "error" ? (
                      <p className="mt-1 text-sm text-zinc-500">No headline: this one failed. Retry it above.</p>
                    ) : (
                      <p className="mt-1 text-sm text-zinc-500 motion-safe:animate-pulse">
                        {d.status === "loading" ? "Finding the site and mapping pages…" : "The eve analyst is reading their pages…"}
                      </p>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Features, news and the watch list side by side; each column scrolls on its own so the page stays short */}
        <div className="grid grid-cols-[minmax(0,1fr)] border-t border-zinc-200 lg:grid-cols-2 xl:grid-cols-[minmax(0,5fr)_minmax(0,4fr)_minmax(0,3fr)]">
          <Column title="New features" count={features.length}>
            {features.length === 0 ? (
              <Empty text={ready.length ? "No recent releases found." : "Waiting for insights…"} />
            ) : (
              <ol>
                {features.map((f, i) => (
                  <Item
                    key={`${f.company}-${f.title}-${i}`}
                    company={<Company name={f.company} color={color(f.company)} home={isHome(f.company)} />}
                    date={f.date}
                    title={f.title}
                    summary={f.summary}
                    url={f.sourceUrl}
                  />
                ))}
              </ol>
            )}
          </Column>

          <Column title="Big news" count={news.length} className="border-t border-zinc-200 bg-zinc-50/70 lg:border-t-0 lg:border-l">
            {news.length === 0 ? (
              <Empty text={ready.length ? "No company-level news found." : "Waiting for insights…"} />
            ) : (
              <ul>
                {news.map((n, i) => (
                  <Item
                    key={`${n.company}-${n.title}-${i}`}
                    company={<Company name={n.company} color={color(n.company)} home={isHome(n.company)} />}
                    badge={<span className={`rounded-full px-2 py-px text-[11px] font-medium capitalize ${NEWS_BADGE[n.kind]}`}>{n.kind}</span>}
                    date={n.date}
                    title={n.title}
                    summary={n.summary}
                    url={n.sourceUrl}
                  />
                ))}
              </ul>
            )}
          </Column>

          <Column
            title="Keep an eye on"
            count={watch.length}
            className="border-t border-zinc-200 lg:col-span-2 xl:col-span-1 xl:border-t-0 xl:border-l"
          >
            {watch.length === 0 ? (
              <Empty text="Nothing yet." />
            ) : (
              <ul>
                {watch.map((w, i) => (
                  <li key={i} className="border-t border-zinc-100 py-3 text-sm first:border-t-0 first:pt-0">
                    <Company name={w.company} color={color(w.company)} home={isHome(w.company)} />
                    <p className="mt-0.5 line-clamp-3 text-zinc-700 dark:text-zinc-300" title={w.text}>
                      {w.text}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Column>
        </div>
      </article>

      {/* Pricing comparison: your own row first, as the baseline */}
      <Section title="Pricing" count={pricingChanges ? pricingChanges : undefined}>
        {ready.length === 0 ? (
          <Empty text="Waiting for insights…" />
        ) : (
          <div className="-mx-3 overflow-x-auto">
            <table className="w-full min-w-[720px] table-fixed text-sm">
              <thead className="text-left text-xs text-zinc-500">
                <tr>
                  <th className="w-[16%] px-3 pb-2 font-medium xl:w-[12%] 3xl:w-[10%]">Company</th>
                  <th className="w-[46%] px-3 pb-2 font-medium xl:w-[40%]">Plans</th>
                  <th className="px-3 pb-2 font-medium">Model and changes</th>
                </tr>
              </thead>
              <tbody className="align-top">
                {ready.map(({ name, data, state }) => {
                  const plans = data.pricing.plans.slice(0, filter ? 20 : PLAN_PREVIEW);
                  const more = filter ? 0 : data.pricing.plans.length - plans.length;
                  return (
                    <tr key={name} className={`border-t border-zinc-100 first:border-t-0 dark:border-zinc-800 ${isHome(name) ? "bg-zinc-50" : ""}`}>
                      <td className="min-w-0 rounded-l-xl px-3 py-2.5">
                        <Company name={name} color={color(name)} home={isHome(name)} />
                        {safeHref(data.pricing.sourceUrl) && (
                          <a
                            href={safeHref(data.pricing.sourceUrl)}
                            target="_blank"
                            rel="noreferrer"
                            title={data.pricing.sourceUrl}
                            className="mt-0.5 block w-fit text-xs text-zinc-500 underline-offset-2 hover:text-zinc-900 hover:underline dark:hover:text-zinc-100"
                          >
                            Pricing page ↗
                          </a>
                        )}
                      </td>
                      <td className="min-w-0 px-3 py-2.5">
                        {plans.length === 0 ? (
                          <span className="text-zinc-500">Not found</span>
                        ) : (
                          <>
                            {/* Plans flow as one tidy run of "name price" pairs; notes show when filtered to the company */}
                            <ul className="flex flex-wrap gap-x-5 gap-y-1.5">
                              {plans.map((p, i) => (
                                <li key={i} className={filter && p.notes ? "basis-full" : ""} title={p.notes || undefined}>
                                  <span className="text-zinc-600">{p.name}</span>{" "}
                                  <span className="font-semibold text-zinc-900 tabular-nums">{p.price}</span>
                                  {filter && p.notes && <span className="ml-2 text-xs text-zinc-500">{p.notes}</span>}
                                </li>
                              ))}
                            </ul>
                            {more > 0 && (
                              <p className="mt-1.5 text-xs text-zinc-500">
                                +{more} more (filter to {name} to see all)
                              </p>
                            )}
                          </>
                        )}
                      </td>
                      <td className="rounded-r-xl px-3 py-2.5">
                        <p className={`max-w-[110ch] text-zinc-700 dark:text-zinc-300 ${filter ? "" : "line-clamp-2"}`} title={data.pricing.summary}>
                          {data.pricing.summary}
                        </p>
                        {data.pricing.changes.length > 0 ? (
                          <ul className="mt-1 max-w-[110ch] list-disc space-y-1 pl-4 text-amber-800 dark:text-amber-300">
                            {data.pricing.changes.map((c, i) => (
                              <li key={i}>{c}</li>
                            ))}
                          </ul>
                        ) : (
                          <p className="mt-1 text-xs text-zinc-500">
                            {state.previousSnapshotAt
                              ? `No changes since the snapshot from ${new Date(state.previousSnapshotAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}.`
                              : "No changes announced. Snapshot saved for next time."}
                          </p>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Section>

      {/* How it was done */}
      <ToolDiagram steps={allSteps} title={filter ? `How ${filter} was analysed` : "How this report was made"} />

      {/* Coverage and sources */}
      <details open={coverageOpen} className={`${SURFACE} p-5 sm:p-6 lg:px-7`}>
        <summary className="cursor-pointer select-none font-display text-lg font-semibold tracking-tight">Coverage: pages found with Decodo map</summary>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm xl:max-w-6xl">
            <thead className="text-left text-xs text-zinc-500">
              <tr>
                <th className="pb-2 font-medium">Company</th>
                {COVERAGE_COLUMNS.map((c) => (
                  <th key={c.id} className="pb-2 text-right font-medium">
                    {c.short}
                  </th>
                ))}
                <th className="pb-2 text-right font-medium">Mapped</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {shown.map((name) => {
                const d = discoveries[name];
                return (
                  <tr key={name}>
                    <td className="py-2">
                      <Company name={name} color={color(name)} home={isHome(name)} />
                    </td>
                    {COVERAGE_COLUMNS.map((c) => {
                      const n = d.status === "done" ? countFor(d.data.categories.find((cat) => cat.id === c.id)) : 0;
                      return (
                        <td key={c.id} className={`py-2 text-right font-mono tabular-nums ${n ? "" : "text-zinc-300 dark:text-zinc-700"}`}>
                          {n || "–"}
                        </td>
                      );
                    })}
                    <td className="py-2 text-right font-mono tabular-nums">{d.status === "done" ? d.data.totalUrls : "…"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {filter && discoveries[filter]?.status === "done" && (
          <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3 3xl:grid-cols-4">
            {(discoveries[filter] as Extract<Discovery, { status: "done" }>).data.categories.map((category) => (
              <CategoryBlock key={category.id} category={category} />
            ))}
          </div>
        )}
        {!filter && <p className="mt-3 text-xs text-zinc-500">Pick a company to see every page found on its site.</p>}
      </details>
    </div>
  );
}

function Problem({ name, message, action, onAction }: { name: string; message: string; action: string; onAction: () => void }) {
  return (
    <div role="alert" className="flex w-fit max-w-full flex-wrap items-center gap-x-6 gap-y-2 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800 dark:bg-red-950/50 dark:text-red-200">
      <span className="min-w-0">
        <span className="font-medium">{name}:</span> {message}
      </span>
      <button type="button" onClick={onAction} className="font-medium underline">
        {action}
      </button>
    </div>
  );
}
