"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { Radar, type Blip } from "./radar";
import { BAY, FOCUS, SHELL, SURFACE, TOP_DOCK_ID } from "./shell";

export type CompanyStatus = "mapping" | "reading" | "done" | "error";

export const STATUS_TEXT: Record<CompanyStatus, string> = {
  mapping: "Mapping site",
  reading: "Reading pages",
  done: "Ready",
  error: "Failed",
};

/** `home` marks the user's own company: listed first, labelled "(you)", drawn in navy instead of a palette colour. */
export type StripCompany = { name: string; color: string; status: CompanyStatus; home?: boolean };

const noSubscribe = () => () => {};

/**
 * The top of the report: a small scope, who the rivals are of, ways back to the console, and the company filter
 * with each company's live status. Once it scrolls under the header, a compact copy docks below the header bar
 * (portalled into the sticky top region) until the report itself scrolls away.
 */
export function ReportStrip({
  company,
  blips,
  scanning,
  companies,
  filter,
  onFilter,
  onDockFilter,
  onChangeCompany,
  onChangeSelection,
}: {
  company: string;
  blips: Blip[];
  scanning: boolean;
  companies: StripCompany[];
  filter: string | null;
  onFilter: (name: string | null) => void;
  /** Filter picked from the docked copy; defaults to onFilter. The report uses it to bring its top into view. */
  onDockFilter?: (name: string | null) => void;
  onChangeCompany?: () => void;
  onChangeSelection?: () => void;
}) {
  const stripRef = useRef<HTMLElement>(null);
  const [docked, setDocked] = useState(false);
  const slot = useSyncExternalStore(noSubscribe, () => document.getElementById(TOP_DOCK_ID), () => null);

  // Docked while the strip is above the header's bottom edge and the report it heads is still on screen. Each
  // observer's box runs from just under the header to far below the viewport, so "above the line" is the only way
  // to stop intersecting: a jump (scrollIntoView, restored scroll) from below the fold to above still registers.
  useEffect(() => {
    const strip = stripRef.current;
    const report = strip?.closest("[data-report]");
    if (!strip || !report) return;
    const top = document.querySelector<HTMLElement>("[data-top-bar]")?.offsetHeight ?? 64;
    let stripGone = false;
    let reportShown = true;
    const sync = () => setDocked(stripGone && reportShown);
    const stripObserver = new IntersectionObserver(
      ([entry]) => {
        stripGone = !entry.isIntersecting;
        sync();
      },
      { rootMargin: `-${top}px 0px 100000px 0px` },
    );
    const reportObserver = new IntersectionObserver(
      ([entry]) => {
        reportShown = entry.isIntersecting;
        sync();
      },
      { rootMargin: `-${top + 160}px 0px 100000px 0px` },
    );
    stripObserver.observe(strip);
    reportObserver.observe(report);
    return () => {
      stripObserver.disconnect();
      reportObserver.disconnect();
    };
  }, []);

  const changeLinks = (onChangeCompany || onChangeSelection) && (
    <>
      {onChangeCompany && (
        <button type="button" onClick={onChangeCompany} className={LINK}>
          Change company
        </button>
      )}
      {onChangeSelection && (
        <button type="button" onClick={onChangeSelection} className={LINK}>
          Change selection
        </button>
      )}
    </>
  );

  return (
    <>
      <section
        ref={stripRef}
        aria-label="Report scope"
        className={`${SURFACE} flex flex-col gap-4 p-3 sm:gap-5 xl:flex-row xl:items-center xl:gap-6 xl:pr-5`}
      >
        <div className="flex items-center gap-4 xl:shrink-0">
          <div className={`grid size-20 shrink-0 place-items-center rounded-[20px] p-2 [background-size:10px_10px] ${BAY}`}>
            <Radar blips={blips} showLabels={false} scanning={scanning} flat />
          </div>
          <div className="min-w-0">
            <p className="text-sm text-zinc-500">Rivals of</p>
            <p className="truncate font-display text-2xl leading-tight font-bold tracking-tight">{company}</p>
            {changeLinks && <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm xl:hidden">{changeLinks}</p>}
          </div>
        </div>

        <div
          className="flex flex-1 flex-wrap items-center gap-2 px-1 pb-1 xl:border-l xl:border-zinc-200 xl:py-1 xl:pl-6"
          role="group"
          aria-label="Filter the report by company"
        >
          <FilterChip active={!filter} onClick={() => onFilter(null)} label="All companies" />
          {companies.map((c) => (
            <FilterChip
              key={c.name}
              active={filter === c.name}
              onClick={() => onFilter(filter === c.name ? null : c.name)}
              label={c.name}
              color={c.color}
              status={c.status}
              home={c.home}
            />
          ))}
        </div>

        {/* From xl the links sit at the bar's right end, where the docked strip keeps them too. */}
        {changeLinks && <p className="hidden shrink-0 gap-x-5 self-center text-sm xl:flex">{changeLinks}</p>}
      </section>

      {slot &&
        docked &&
        createPortal(
          <DockedStrip
            company={company}
            companies={companies}
            filter={filter}
            onFilter={onDockFilter ?? onFilter}
            links={changeLinks}
          />,
          slot,
        )}
    </>
  );
}

/** The compact strip that rides under the header bar: one row, chips scroll sideways instead of wrapping. */
function DockedStrip({
  company,
  companies,
  filter,
  onFilter,
  links,
}: {
  company: string;
  companies: StripCompany[];
  filter: string | null;
  onFilter: (name: string | null) => void;
  links: React.ReactNode;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [hidden, setHidden] = useState({ count: 0, failed: false });
  // Chip widths change with status text, so re-measure whenever a status does.
  const statusKey = companies.map((c) => `${c.name}:${c.status}`).join("|");

  // Chips cut off at the track's right edge: counted for the "+N" chip, which turns red if a failed one is among them.
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const measure = () => {
      const edge = track.scrollLeft + track.clientWidth + 1;
      const cut = [...track.querySelectorAll<HTMLElement>("[data-chip]")].filter((c) => c.offsetLeft + c.offsetWidth > edge);
      setHidden((prev) => {
        const failed = cut.some((c) => c.dataset.chip === "error");
        return prev.count === cut.length && prev.failed === failed ? prev : { count: cut.length, failed };
      });
    };
    // A ResizeObserver reports once on observe, which covers the first measurement.
    const observer = new ResizeObserver(measure);
    observer.observe(track);
    track.addEventListener("scroll", measure, { passive: true });
    return () => {
      observer.disconnect();
      track.removeEventListener("scroll", measure);
    };
  }, [statusKey]);

  function showRest() {
    const track = trackRef.current;
    if (!track) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    track.scrollTo({ left: track.scrollWidth, behavior: reduce ? "auto" : "smooth" });
  }

  return (
    <div
      aria-label="Report scope (pinned)"
      role="region"
      className="border-b border-zinc-300/80 bg-chart shadow-[0_10px_28px_-22px_oklch(0.235_0.06_266/0.55)] motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-top-1 motion-safe:duration-200"
    >
      <div className={`${SHELL} flex h-12 items-center gap-3 sm:h-14 sm:gap-5`}>
        <p className="hidden shrink-0 items-center gap-2.5 md:flex">
          <span className="relative grid size-7 place-items-center rounded-full bg-white ring-1 ring-zinc-300" aria-hidden="true">
            <span className="size-2 rounded-full bg-zinc-900" />
            <span className="absolute top-1 right-1 size-1.5 rounded-full bg-contact" />
          </span>
          <span className="text-sm text-zinc-500">
            Rivals of <span className="font-display text-base font-bold tracking-tight text-zinc-900">{company}</span>
          </span>
        </p>
        <div
          ref={trackRef}
          role="group"
          aria-label="Filter the report by company"
          className={`relative -my-2 flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto py-2 [scrollbar-width:none] md:border-l md:border-zinc-300/80 md:pl-5 [&::-webkit-scrollbar]:hidden ${
            hidden.count ? "[mask-image:linear-gradient(to_left,transparent,black_3rem)]" : ""
          }`}
        >
          <FilterChip compact active={!filter} onClick={() => onFilter(null)} label="All" />
          {companies.map((c) => (
            <FilterChip
              key={c.name}
              compact
              active={filter === c.name}
              onClick={() => onFilter(filter === c.name ? null : c.name)}
              label={c.name}
              color={c.color}
              status={c.status}
              home={c.home}
            />
          ))}
        </div>
        {hidden.count > 0 && (
          <button
            type="button"
            onClick={showRest}
            aria-label={`Show ${hidden.count} more ${hidden.count === 1 ? "company" : "companies"}${hidden.failed ? ", including a failed one" : ""}`}
            className={`-ml-1 inline-flex shrink-0 items-center gap-1 rounded-full border py-1 pr-2.5 pl-2 text-[13px] font-medium tabular-nums ${FOCUS} ${
              hidden.failed ? "border-red-200 bg-red-50 text-red-700 hover:border-red-400" : "border-zinc-300 bg-white text-zinc-700 hover:border-zinc-500"
            }`}
          >
            {hidden.failed && <StatusMark status="error" color="" />}+{hidden.count}
          </button>
        )}
        {links && <p className="hidden shrink-0 gap-x-4 text-sm lg:flex">{links}</p>}
      </div>
    </div>
  );
}

const LINK = `rounded font-medium whitespace-nowrap text-zinc-600 underline underline-offset-2 hover:text-zinc-950 ${FOCUS}`;

/** A company's colour dot, pulsing while it is still being read, swapped for a "!" if it failed. */
export function StatusMark({ status, color, ring = false }: { status: CompanyStatus; color: string; ring?: boolean }) {
  if (status === "error")
    return (
      <span className="grid size-3.5 place-items-center rounded-full bg-red-100 text-[10px] leading-none font-bold text-red-700" aria-hidden="true">
        !
      </span>
    );
  const halo = ring ? "ring-[1.5px] ring-white" : "";
  if (status !== "done")
    return (
      <span className="relative flex size-2" aria-hidden="true">
        <span className={`absolute inset-0 rounded-full motion-safe:animate-ping-slow ${color}`} />
        <span className={`relative size-2 rounded-full ${color} ${halo}`} />
      </span>
    );
  return <span className={`size-2 rounded-full ${color} ${halo}`} aria-hidden="true" />;
}

function FilterChip({
  active,
  onClick,
  label,
  color,
  status,
  home = false,
  compact = false,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  color?: string;
  status?: CompanyStatus;
  home?: boolean;
  compact?: boolean;
}) {
  // The dot already says "ready", so only pending and failed companies get a word. Keeps the chips on one row.
  const statusText = status && status !== "done" ? STATUS_TEXT[status] : null;
  return (
    <button
      type="button"
      data-chip={status ?? "all"}
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex shrink-0 items-center gap-2 rounded-full border whitespace-nowrap transition ${FOCUS} ${
        compact ? "py-1 pr-2.5 pl-3 text-[13px]" : "py-1.5 pr-3 pl-3.5 text-sm"
      } ${
        active
          ? "border-zinc-900 bg-zinc-900 text-white"
          : home
            ? "border-zinc-400 bg-white text-zinc-900 hover:border-zinc-600"
            : "border-zinc-300 bg-white text-zinc-800 hover:border-zinc-500"
      }`}
    >
      {color && status && <StatusMark status={status} color={color} ring={active && home} />}
      <span className="font-medium">
        {label}
        {home && <span className={`ml-1 font-normal ${active ? "text-white/70" : "text-zinc-500"}`}>(you)</span>}
      </span>
      {statusText && (
        <span
          className={`text-xs ${active ? "text-white/70" : status === "error" ? "font-medium text-red-700" : "text-zinc-500"}`}
        >
          {statusText}
        </span>
      )}
    </button>
  );
}
