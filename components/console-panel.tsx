"use client";

import { useEffect, useId, useRef, useState } from "react";
import { CachedNote, ErrorNote } from "./notes";
import { Radar } from "./radar";
import { safeHref } from "./report";
import { BAY, FOCUS, PRIMARY, SECONDARY, SURFACE } from "./shell";

export type PanelCandidate = {
  name: string;
  mentions: number;
  selected: boolean;
  domain?: string;
  custom?: boolean;
  /** Search results that named this competitor; the first is shown as "seen in" on wide screens. */
  sources?: { title: string; link?: string }[];
};

export type PanelSearch = { company: string; queries: string[]; cachedAt?: number };

const FIELD =
  "h-12 w-full min-w-0 rounded-xl border border-zinc-300 bg-zinc-50 px-4 text-base outline-none transition focus:border-violet-600 focus:bg-white focus:ring-4 focus:ring-violet-600/15";

/** Page heading for the signed-in tracker. Side by side from xl, the intro sitting on the title's baseline. */
export function TrackerIntro() {
  return (
    <header className="mb-8 sm:mb-10 xl:flex xl:items-baseline-last xl:gap-x-16 3xl:gap-x-24">
      <h1 className="text-4xl leading-[1.05] font-bold tracking-tight sm:text-5xl xl:shrink-0 3xl:text-6xl">
        What are your rivals shipping?
      </h1>
      <p className="mt-4 max-w-[62ch] text-lg leading-relaxed text-pretty text-zinc-600 xl:mt-0">
        Enter a company. Decodo search finds its competitors and maps their sites, then an eve agent reads them and
        your own site into a report you can filter and chat with.
      </p>
    </header>
  );
}

/**
 * The console: one instrument panel. The radar sits in a tinted bay on the left; the numbered steps sit on the
 * right. Once competitors are found, step 1 folds to the company name and step 2 becomes a ranked list whose bars
 * match radar proximity. Presentational: every piece of tracker state comes in through props.
 */
export function ConsolePanel({
  company,
  onCompanyChange,
  onFind,
  searching,
  error,
  found,
  onRefreshSearch,
  candidates,
  onToggle,
  onAdd,
  onDiscover,
  discovering,
  reportStarted = false,
  onCollapse,
  editingCompany,
  onEditCompany,
}: {
  company: string;
  onCompanyChange: (value: string) => void;
  onFind: (e?: React.FormEvent) => void;
  searching: boolean;
  error?: string | null;
  found: PanelSearch | null;
  onRefreshSearch?: () => void;
  candidates: PanelCandidate[];
  onToggle: (name: string) => void;
  /** Returns false when the name was rejected (empty or a duplicate), so the form keeps what was typed. */
  onAdd: (name: string, domain: string) => boolean;
  onDiscover: () => void;
  discovering: boolean;
  /** True once a report exists below, so the panel can offer a way back to it. */
  reportStarted?: boolean;
  onCollapse?: () => void;
  /** Whether step 1 shows the full input after competitors were found. */
  editingCompany: boolean;
  onEditCompany: (editing: boolean) => void;
}) {
  const [hovered, setHovered] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const inputId = useId();

  const selected = candidates.filter((c) => c.selected);
  // The searched company is analysed with its rivals; a candidate with the same name is the same company.
  const own = found?.company.trim().toLowerCase();
  const rivals = selected.filter((c) => c.name.toLowerCase() !== own).length;
  const plural = rivals === 1 ? "" : "s";
  const max = Math.max(1, ...candidates.map((c) => c.mentions));
  const showForm = !found || editingCompany;
  const blips = candidates.map((c) => ({ name: c.name, strength: c.mentions, selected: c.selected, custom: c.custom }));

  // "Change" (here or from the report strip) opens step 1 with the cursor in the field.
  useEffect(() => {
    if (found && editingCompany) inputRef.current?.focus();
  }, [found, editingCompany]);

  const bayStatus = searching
    ? "Scanning search results"
    : discovering
      ? "Reading their sites"
      : found
        ? `${candidates.length} found`
        : "Waiting for a company";

  return (
    <section
      aria-label="Competitor console"
      className={`${SURFACE} overflow-hidden shadow-[0_1px_0_oklch(0.84_0.02_254),0_32px_64px_-48px_oklch(0.235_0.06_266/0.45)]`}
    >
      {/* Before a search the bay and the steps split evenly; after it the bay keeps a capped square and the ranked
          list takes the rest of the width. */}
      <div
        className={`grid lg:grid-cols-2 ${
          found
            ? "xl:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] 2xl:grid-cols-[minmax(0,36rem)_minmax(0,1fr)] 3xl:grid-cols-[minmax(0,42rem)_minmax(0,1fr)]"
            : ""
        }`}
      >
        {/* Scope bay */}
        <div className={`relative flex flex-col border-b border-zinc-200 p-5 sm:p-8 lg:border-r lg:border-b-0 ${BAY}`}>
          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="font-medium text-zinc-800">{found ? `Rivals of ${found.company}` : "Radar"}</span>
            <span className="inline-flex items-center gap-2 text-zinc-500">
              <span className="relative flex size-2" aria-hidden="true">
                {(searching || discovering) && (
                  <span className="absolute inset-0 rounded-full bg-violet-500 motion-safe:animate-ping-slow" />
                )}
                <span className="relative size-2 rounded-full bg-violet-500" />
              </span>
              {bayStatus}
            </span>
          </div>

          <div className="flex flex-1 flex-col items-center justify-center py-6">
            <Radar
              center={found?.company ?? (company.trim() || undefined)}
              blips={blips}
              scanning={searching || discovering}
              flat
              onToggle={found ? onToggle : undefined}
              onHover={found ? setHovered : undefined}
              highlight={hovered}
              className={`max-w-[380px] sm:max-w-[440px] xl:max-w-[500px] ${found ? "3xl:max-w-[560px]" : "2xl:max-w-[560px]"}`}
            />
            {/* Readout seated on the scope's bottom rim */}
            {found && candidates.length > 0 && (
              <p className="relative z-10 -mt-4 rounded-full bg-zinc-900 px-4 py-1.5 text-sm font-medium text-white tabular-nums shadow-lg shadow-zinc-900/20">
                {selected.length} of {candidates.length} selected
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-xs text-zinc-600">
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-contact ring-2 ring-white" aria-hidden="true" />
                Tracking
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-full border-[1.5px] border-zinc-500 bg-white" aria-hidden="true" />
                Found, not tracked
              </span>
            </div>
            <span>
              {found ? "Closer to the middle means more search results mention them" : "Competitors appear here once the search finishes"}
            </span>
          </div>
        </div>

        {/* Steps */}
        <ol className={`flex min-w-0 flex-col p-5 sm:p-8 lg:p-10 ${found ? "3xl:px-14" : "2xl:justify-center 2xl:px-14"}`}>
          <Step n={1} title="Company" state={found ? "done" : "active"} grow={!found} narrow>
            {showForm ? (
              <>
                <form onSubmit={onFind} className="flex flex-col gap-3 sm:flex-row" aria-label="Find competitors">
                  <label htmlFor={inputId} className="sr-only">
                    Company name
                  </label>
                  <input
                    ref={inputRef}
                    id={inputId}
                    value={company}
                    onChange={(e) => onCompanyChange(e.target.value)}
                    placeholder="e.g. Linear, Notion, Figma"
                    maxLength={80}
                    className={`${FIELD} sm:flex-1`}
                  />
                  <button
                    type="submit"
                    disabled={searching || !company.trim()}
                    className={`${found ? SECONDARY : PRIMARY} h-12 shrink-0 px-6`}
                  >
                    {searching ? "Scanning…" : found ? "Search again" : "Find competitors"}
                  </button>
                </form>
                {found && (
                  <button
                    type="button"
                    onClick={() => {
                      onCompanyChange(found.company);
                      onEditCompany(false);
                    }}
                    className={`mt-2 rounded text-sm font-medium text-zinc-600 underline underline-offset-2 hover:text-zinc-950 ${FOCUS}`}
                  >
                    Keep {found.company}
                  </button>
                )}
                {searching && <p className="mt-3 text-sm text-zinc-500">Running 2 Decodo searches…</p>}
                {!found && !searching && (
                  <p className="mt-3 text-sm text-zinc-500">Two Decodo searches look for its competitors and alternatives.</p>
                )}
                {error && !found && <ErrorNote message={error} />}
              </>
            ) : (
              <div className="flex items-center justify-between gap-3 sm:justify-start sm:gap-5">
                <p className="truncate font-display text-2xl font-semibold tracking-tight">{found.company}</p>
                <button type="button" onClick={() => onEditCompany(true)} className={`${SECONDARY} h-9 shrink-0 px-3.5 text-sm`}>
                  Change
                </button>
              </div>
            )}
          </Step>

          <Step
            n={2}
            title="Pick who to track"
            aside={found ? `${candidates.length} found` : undefined}
            state={found ? (reportStarted ? "done" : "active") : "upcoming"}
            grow={!found}
          >
            {found ? (
              <>
                <p className="text-sm leading-relaxed text-zinc-600">
                  Found in two Decodo searches: {found.queries.map((q) => `“${q}”`).join(" and ")}
                  {found.cachedAt && onRefreshSearch && (
                    <>
                      {" · "}
                      <CachedNote at={found.cachedAt} onRefresh={onRefreshSearch} />
                    </>
                  )}
                </p>
                {error && <ErrorNote message={error} />}
                <RankedList candidates={candidates} max={max} hovered={hovered} onHover={setHovered} onToggle={onToggle} />
                <AddForm onAdd={onAdd} />
              </>
            ) : (
              <p className="text-sm leading-relaxed text-zinc-500">
                The most-mentioned sit closest to the middle and are picked for you. Swap any of them or add your own.
              </p>
            )}
          </Step>

          <Step n={3} title="Report" state={found ? "active" : "upcoming"} last grow={!found} narrow>
            {found ? (
              <div className="flex flex-col items-start gap-2.5">
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                  <button
                    type="button"
                    onClick={onDiscover}
                    disabled={rivals === 0 || discovering}
                    className={`${PRIMARY} h-12 px-6`}
                  >
                    {discovering
                      ? `Tracking ${found.company} and ${rivals} competitor${plural}…`
                      : `Track ${found.company} and ${rivals} competitor${plural}`}
                  </button>
                  {reportStarted && onCollapse && (
                    <button
                      type="button"
                      onClick={onCollapse}
                      className={`rounded text-sm font-medium text-zinc-700 underline underline-offset-2 hover:text-zinc-950 ${FOCUS}`}
                    >
                      Back to the report
                    </button>
                  )}
                </div>
                <p className="text-sm text-zinc-500">
                  Decodo maps each site, {found.company}&rsquo;s included, then an eve agent reads the pages that matter.
                </p>
              </div>
            ) : (
              <>
                <p className="text-sm leading-relaxed text-zinc-500">
                  Decodo maps each site, then an eve agent reads changelogs, pricing and news into one report you can
                  filter and chat with.
                </p>
                <p className="mt-6 border-t border-zinc-200 pt-4 text-sm text-zinc-500">
                  Takes about a minute per competitor. Results are kept for an hour.
                </p>
              </>
            )}
          </Step>
        </ol>
      </div>
    </section>
  );
}

/** A numbered step: filled when done, blue outline when active, grey while upcoming. */
function Step({
  n,
  title,
  aside,
  state,
  last = false,
  grow = false,
  narrow = false,
  children,
}: {
  n: number;
  title: string;
  aside?: string;
  state: "done" | "active" | "upcoming";
  last?: boolean;
  /** Share the column's spare height, so a short step list still spans the radar bay. From 2xl the bay is tall
   * enough that the gaps would gape, so the steps keep their own height and sit centred instead. */
  grow?: boolean;
  /** Cap the step's measure: forms and buttons shouldn't stretch across a wide column. */
  narrow?: boolean;
  children: React.ReactNode;
}) {
  const marker =
    state === "done"
      ? "border-zinc-900 bg-zinc-900 text-white"
      : state === "active"
        ? "border-violet-600 bg-white text-violet-700"
        : "border-zinc-300 bg-white text-zinc-400";
  return (
    <li className={`relative min-w-0 pl-11 ${last ? "" : "pb-8"} ${grow ? "lg:flex-1 2xl:flex-none" : ""} ${narrow ? "max-w-3xl" : ""}`}>
      {!last && <span className="absolute top-9 bottom-1.5 left-[15px] w-px bg-zinc-200" aria-hidden="true" />}
      <span
        className={`absolute top-0 left-0 grid size-8 place-items-center rounded-full border-2 text-sm font-bold tabular-nums ${marker}`}
        aria-hidden="true"
      >
        {n}
      </span>
      <h2
        className={`flex min-h-8 items-center justify-between gap-3 text-lg font-semibold tracking-tight ${
          state === "upcoming" ? "text-zinc-400" : ""
        }`}
      >
        <span>
          <span className="sr-only">Step {n}: </span>
          {title}
        </span>
        {aside && <span className="font-sans text-sm font-medium text-zinc-500 tabular-nums">{aside}</span>}
      </h2>
      <div className="mt-3">{children}</div>
    </li>
  );
}

function RankedList({
  candidates,
  max,
  hovered,
  onHover,
  onToggle,
}: {
  candidates: PanelCandidate[];
  max: number;
  hovered: string | null;
  onHover: (name: string | null) => void;
  onToggle: (name: string) => void;
}) {
  if (candidates.length === 0) return null;
  // Wide screens add a "seen in" column: the first search result that named the competitor.
  const cols =
    "grid grid-cols-[1.125rem_minmax(0,9rem)_minmax(0,1fr)_2.5rem] items-center gap-x-4 sm:grid-cols-[1.125rem_minmax(0,13rem)_minmax(0,1fr)_2.5rem] 2xl:grid-cols-[1.125rem_minmax(0,13rem)_minmax(6rem,16rem)_2.5rem_minmax(0,1fr)] 2xl:gap-x-6 3xl:grid-cols-[1.125rem_minmax(0,13rem)_minmax(6rem,14rem)_2.5rem_minmax(0,1fr)]";

  return (
    <div className="mt-5">
      <div className={`${cols} px-3 pb-2 text-xs text-zinc-500`} aria-hidden="true">
        <span />
        <span>Name</span>
        <span>Mentions in search</span>
        <span />
        <span className="hidden 2xl:block">Seen in</span>
      </div>

      <ul className="border-t border-zinc-200" onMouseLeave={() => onHover(null)}>
        {candidates.map((c) => {
          // Same scale as the radar: the bar is as long as the contact is close to the middle.
          const pct = c.custom ? 0 : Math.round((c.mentions / max) * 100);
          return (
            <li key={c.name} className="border-b border-zinc-100">
              <label
                onMouseEnter={() => onHover(c.name)}
                title={c.sources?.map((s) => s.title).join("\n") || c.domain || "Added by you"}
                className={`${cols} cursor-pointer rounded-lg px-3 py-2 transition-colors ${
                  hovered === c.name ? "bg-violet-50" : "hover:bg-zinc-50"
                }`}
              >
                <span className="relative grid size-[18px] place-items-center">
                  <input
                    type="checkbox"
                    checked={c.selected}
                    onChange={() => onToggle(c.name)}
                    onFocus={() => onHover(c.name)}
                    onBlur={() => onHover(null)}
                    aria-label={c.custom ? `${c.name} (added by you)` : `${c.name}, mentioned in ${c.mentions} results`}
                    className={`peer size-[18px] cursor-pointer appearance-none rounded-[5px] border-[1.5px] border-zinc-400 bg-white checked:border-zinc-900 checked:bg-zinc-900 ${FOCUS}`}
                  />
                  <svg
                    viewBox="0 0 12 12"
                    aria-hidden="true"
                    className="pointer-events-none absolute hidden size-3 text-white peer-checked:block"
                  >
                    <path d="M2.5 6.2 5 8.5 9.5 3.5" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
                <span className={`truncate text-[15px] ${c.selected ? "font-semibold text-zinc-900" : "font-medium text-zinc-600"}`}>
                  {c.name}
                  {c.domain && <span className="ml-2 font-mono text-xs font-normal text-zinc-500">{c.domain}</span>}
                </span>
                <span className="relative h-2 overflow-hidden rounded-full bg-zinc-100" aria-hidden="true">
                  {c.custom ? (
                    <span className="absolute inset-y-0 left-0 w-full bg-[repeating-linear-gradient(90deg,oklch(0.84_0.02_254)_0_4px,transparent_4px_8px)]" />
                  ) : (
                    <span
                      className={`absolute inset-y-0 left-0 rounded-full transition-[width,background-color] ${c.selected ? "bg-contact" : "bg-zinc-300"}`}
                      style={{ width: `${pct}%` }}
                    />
                  )}
                </span>
                <span className="text-right text-sm text-zinc-600 tabular-nums" aria-hidden="true">
                  {c.custom ? <span className="text-xs text-zinc-500">added</span> : c.mentions}
                </span>
                <SeenIn candidate={c} />
              </label>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function hostOf(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

/** The top search result that named a competitor: host, then title, plus how many more. Wide screens only. */
function SeenIn({ candidate }: { candidate: PanelCandidate }) {
  const [first, ...rest] = candidate.sources ?? [];
  const href = safeHref(first?.link);
  if (!first)
    return (
      <span className="hidden truncate text-sm text-zinc-400 2xl:block">
        {candidate.custom ? (candidate.domain ? `Added by you · ${candidate.domain}` : "Added by you") : "–"}
      </span>
    );
  const body = (
    <>
      {href && <span className="shrink-0 font-mono text-[11px] text-zinc-500">{hostOf(href)}</span>}
      <span className="min-w-0 truncate">{first.title}</span>
    </>
  );
  return (
    <span className="hidden min-w-0 items-baseline gap-2 text-sm text-zinc-600 2xl:flex">
      {href ? (
        <a
          href={href}
          target="_blank"
          rel="noreferrer"
          title={first.title}
          onClick={(e) => e.stopPropagation()}
          className={`flex min-w-0 items-baseline gap-2 rounded hover:text-zinc-950 hover:underline ${FOCUS}`}
        >
          {body}
        </a>
      ) : (
        <span className="flex min-w-0 items-baseline gap-2">{body}</span>
      )}
      {rest.length > 0 && <span className="shrink-0 text-xs text-zinc-400 tabular-nums">+{rest.length}</span>}
    </span>
  );
}

function AddForm({ onAdd }: { onAdd: (name: string, domain: string) => boolean }) {
  const [name, setName] = useState("");
  const [domain, setDomain] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!onAdd(name.trim(), domain.trim())) return;
        setName("");
        setDomain("");
      }}
      className="mt-4 flex max-w-3xl flex-col gap-2 sm:flex-row"
      aria-label="Add a competitor"
    >
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Add a competitor"
        aria-label="Competitor name"
        className={`${FIELD} text-sm sm:flex-1`}
      />
      <input
        value={domain}
        onChange={(e) => setDomain(e.target.value)}
        placeholder="Domain, if you know it"
        aria-label="Competitor domain (optional)"
        className={`${FIELD} text-sm sm:flex-1`}
      />
      <button type="submit" disabled={!name.trim()} className={`${SECONDARY} h-12 shrink-0 px-5 text-sm`}>
        Add
      </button>
    </form>
  );
}
