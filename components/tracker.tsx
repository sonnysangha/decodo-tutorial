"use client";

import { useRef, useState } from "react";
import type { CategoryId } from "@/lib/classify";
import type { CompetitorCandidate } from "@/lib/competitors";
import type { InsightsEvent } from "@/lib/insights-schema";
import type { TraceStep } from "@/lib/trace";
import type { DiscoverResult, Discovery, FindCompetitorsResult, InsightsState } from "@/lib/tracker-types";
import { ALL, ChatDock, type DockCompany } from "./chat-dock";
import { ConsolePanel, TrackerIntro } from "./console-panel";
import { CachedNote } from "./notes";
import { companyColor, Report } from "./report";
import { SHELL } from "./shell";
import { ToolTally } from "./tool-diagram";

type Candidate = CompetitorCandidate & { selected: boolean; domain?: string; custom?: boolean };

const DEFAULT_SELECTED = 6;

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({ error: `Request failed (${res.status})` }));
  if (!res.ok) throw new Error(data.error ?? `Request failed (${res.status})`);
  return data as T;
}

export function Tracker() {
  const [company, setCompany] = useState("");
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [found, setFound] = useState<FindCompetitorsResult | null>(null);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [discoveries, setDiscoveries] = useState<Record<string, Discovery>>({});
  const [insights, setInsights] = useState<Record<string, InsightsState>>({});
  const [competitorTrace, setCompetitorTrace] = useState<TraceStep[]>([]);
  // The searched company itself, analysed alongside its rivals: the baseline for the report and the chat.
  const [home, setHome] = useState<string | null>(null);
  // One filter drives both the report and the chat scope; null means all companies.
  const [filter, setFilter] = useState<string | null>(null);
  // Chat sessions the signed-in user created, keyed by company name (or ALL).
  const [chatSessions, setChatSessions] = useState<Record<string, string>>({});
  // Once a report exists the console folds away; "Change company" / "Change selection" bring it back.
  const [panelOpen, setPanelOpen] = useState(false);
  const [editingCompany, setEditingCompany] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  const selected = candidates.filter((c) => c.selected);
  const done = Object.entries(discoveries).flatMap(([, d]) => (d.status === "done" ? [d.data] : []));
  const discovering =
    Object.values(discoveries).some((d) => d.status === "loading") ||
    Object.values(insights).some((i) => i.status === "running");
  const allSteps = [
    ...competitorTrace,
    ...done.flatMap((d) => d.trace),
    ...Object.values(insights).flatMap((i) => i.steps),
  ];

  async function onFindCompetitors(e?: React.FormEvent, refresh = false) {
    e?.preventDefault();
    const name = company.trim();
    if (!name) return;
    setSearching(true);
    setSearchError(null);
    setFound(null);
    setCandidates([]);
    setDiscoveries({});
    setInsights({});
    setCompetitorTrace([]);
    setHome(null);
    setFilter(null);
    setChatSessions({});
    setPanelOpen(false);
    setEditingCompany(false);
    try {
      const data = await postJson<FindCompetitorsResult>("/api/competitors", { company: name, refresh });
      setFound(data);
      setCompetitorTrace(data.trace ?? []);
      setCandidates(data.candidates.map((c, i) => ({ ...c, selected: i < DEFAULT_SELECTED })));
      if (data.candidates.length === 0) setSearchError("No competitors found in search results. Add some below.");
    } catch (err) {
      setSearchError(err instanceof Error ? err.message : "Search failed.");
    } finally {
      setSearching(false);
    }
  }

  function toggle(name: string) {
    setCandidates((list) => list.map((c) => (c.name === name ? { ...c, selected: !c.selected } : c)));
  }

  /** Adds a competitor the search missed; false (keep the form as typed) when empty or already listed. */
  function addCompetitor(rawName: string, rawDomain: string) {
    const name = rawName.trim();
    if (!name || candidates.some((c) => c.name.toLowerCase() === name.toLowerCase())) return false;
    setCandidates((list) => [
      ...list,
      { name, mentions: 0, sources: [], selected: true, custom: true, domain: rawDomain.trim() || undefined },
    ]);
    return true;
  }

  /** Reopens the console above the report and scrolls to it, optionally with the company field open. */
  function reopenPanel(changeCompany: boolean) {
    setPanelOpen(true);
    setEditingCompany(changeCompany);
    requestAnimationFrame(() => panelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  async function discoverOne(c: Pick<Candidate, "name" | "domain">, refresh = false) {
    setDiscoveries((d) => ({ ...d, [c.name]: { status: "loading" } }));
    try {
      const data = await postJson<DiscoverResult>("/api/discover", { name: c.name, domain: c.domain, refresh });
      setDiscoveries((d) => ({ ...d, [c.name]: { status: "done", data } }));
      void runInsights(c.name, data, refresh);
    } catch (err) {
      setDiscoveries((d) => ({
        ...d,
        [c.name]: { status: "error", error: err instanceof Error ? err.message : "Discovery failed." },
      }));
    }
  }

  /** Asks the eve analyst to read the key pages and write insights, streaming its tool calls. */
  async function runInsights(name: string, data: DiscoverResult, refresh = false) {
    const update = (patch: Partial<InsightsState>) =>
      setInsights((all) => ({ ...all, [name]: { ...(all[name] ?? { status: "running", steps: [] }), ...patch } }));
    setInsights((all) => ({ ...all, [name]: { status: "running", steps: [] } }));

    const pick = (id: CategoryId, hubs: number, entries: number) => {
      const c = data.categories.find((cat) => cat.id === id);
      return c ? [...c.hubs.slice(0, hubs), ...c.entries.slice(0, entries)].map((p) => p.url) : [];
    };
    const pages = {
      changelog: pick("changelog", 2, 4),
      pricing: pick("pricing", 2, 0),
      news: pick("news", 2, 4),
      security: pick("security", 1, 1),
      careers: pick("careers", 1, 0),
    };

    try {
      const res = await fetch("/api/insights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, domain: data.domain, pages, refresh }),
      });
      if (!res.ok || !res.body) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? `Insights failed (${res.status})`);
      }
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let buffer = "";
      for (;;) {
        const { value, done: finished } = await reader.read();
        if (finished) break;
        buffer += value;
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          const event = JSON.parse(line) as InsightsEvent;
          if (event.type === "step") {
            setInsights((all) => {
              const current = all[name] ?? { status: "running" as const, steps: [] };
              const steps = current.steps.some((s) => s.id === event.step.id)
                ? current.steps.map((s) => (s.id === event.step.id ? event.step : s))
                : [...current.steps, event.step];
              return { ...all, [name]: { ...current, steps } };
            });
          } else if (event.type === "done") {
            update({
              status: "done",
              insights: event.insights,
              previousSnapshotAt: event.previousSnapshotAt,
              cachedAt: event.cachedAt,
            });
          } else {
            update({ status: "error", error: event.error });
          }
        }
      }
    } catch (err) {
      update({ status: "error", error: err instanceof Error ? err.message : "Insights failed." });
    }
  }

  /**
   * Discovers and analyses the searched company and every selected competitor in one batch. The company goes
   * first (so it leads the report); a candidate with the same name is the same company and isn't run twice.
   */
  function discoverAll(refresh = false) {
    const own = found?.company.trim() || null;
    const twin = own ? selected.find((c) => c.name.toLowerCase() === own.toLowerCase()) : undefined;
    const rivals = own ? selected.filter((c) => c !== twin) : selected;
    setDiscoveries({});
    setInsights({});
    setHome(own);
    setFilter(null);
    setChatSessions({});
    setPanelOpen(false);
    if (own) void discoverOne({ name: own, domain: twin?.domain }, refresh);
    rivals.forEach((c) => void discoverOne(c, refresh));
  }

  const keys = Object.keys(discoveries);
  const names = home && keys.includes(home) ? [home, ...keys.filter((n) => n !== home)] : keys;
  const cacheTimes = [
    ...done.map((d) => d.cachedAt),
    ...Object.values(insights).map((i) => i.cachedAt),
  ].filter((t): t is number => typeof t === "number");
  const oldestCache = cacheTimes.length ? Math.min(...cacheTimes) : undefined;
  // The home company leads the chat's scope list too, so the chat can be pointed at it alone.
  const dockCompanies: DockCompany[] = names.flatMap((name) => {
    const state = insights[name];
    return state?.status === "done" ? [{ name, color: companyColor(name, names, home) }] : [];
  });

  function entryFor(name: string) {
    const d = discoveries[name];
    return { name, domain: d?.status === "done" ? d.data.domain : undefined, insights: insights[name]?.insights };
  }

  /**
   * Client context sent with each chat message. The home company's insights always travel separately as
   * yourCompany; companies holds the competitors in scope (every finished one, or the one picked).
   */
  function contextFor(key: string) {
    const ownScope = home !== null && key === home;
    const companies = (key === ALL ? names.filter((n) => n !== home) : ownScope ? [] : [key])
      .map(entryFor)
      .filter((c) => c.insights);
    const own = home ? entryFor(home) : null;
    return JSON.stringify({
      mode: key === ALL ? "all-companies" : "one-company",
      note:
        "yourCompany is the user's own company; competitors are in companies. Compare against yourCompany and frame advice from its point of view. Cite sourceUrl; use the tools for anything the insights miss." +
        (ownScope ? " This chat is scoped to the user's own company: it is in yourCompany, so companies is empty." : ""),
      yourCompany: own ? { ...own, insights: own.insights ?? null } : null,
      companies,
    });
  }

  const reportStarted = names.length > 0;

  return (
    <div className={`${SHELL} pt-8 sm:pt-12 ${dockCompanies.length ? "pb-48 sm:pb-52" : "pb-16"}`}>
      <TrackerIntro />

      {(!reportStarted || panelOpen) && (
        <div ref={panelRef} className="scroll-mt-20 sm:scroll-mt-24">
          <ConsolePanel
            company={company}
            onCompanyChange={setCompany}
            onFind={onFindCompetitors}
            searching={searching}
            error={searchError}
            found={found}
            onRefreshSearch={() => void onFindCompetitors(undefined, true)}
            candidates={candidates}
            onToggle={toggle}
            onAdd={addCompetitor}
            onDiscover={() => discoverAll()}
            discovering={discovering}
            reportStarted={reportStarted}
            onCollapse={() => setPanelOpen(false)}
            editingCompany={editingCompany}
            onEditCompany={setEditingCompany}
          />
        </div>
      )}

      {reportStarted && (
        <div className={panelOpen ? "mt-12" : ""}>
          <Report
            company={found?.company ?? company}
            home={home}
            blips={candidates.map((c) => ({ name: c.name, strength: c.mentions, selected: c.selected, custom: c.custom }))}
            discoveries={discoveries}
            insights={insights}
            competitorTrace={competitorTrace}
            filter={filter}
            onFilter={setFilter}
            onRetryDiscovery={(name) => void discoverOne(candidates.find((c) => c.name === name) ?? { name })}
            onRerunInsights={(name) => {
              const d = discoveries[name];
              if (d?.status === "done") void runInsights(name, d.data);
            }}
            onChangeCompany={() => reopenPanel(true)}
            onChangeSelection={() => reopenPanel(false)}
            toolbar={
              <>
                {oldestCache && !discovering && <CachedNote at={oldestCache} onRefresh={() => discoverAll(true)} label="Refresh all" />}
                {allSteps.length > 0 && (
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="whitespace-nowrap">Decodo + eve calls this run</span> <ToolTally steps={allSteps} />
                  </span>
                )}
              </>
            }
          />
        </div>
      )}

      {dockCompanies.length > 0 && (
        <ChatDock
          companies={dockCompanies}
          scope={filter}
          onScope={setFilter}
          contextFor={contextFor}
          sessions={chatSessions}
          onSession={(key, id) => setChatSessions((all) => (all[key] === id ? all : { ...all, [key]: id }))}
        />
      )}
    </div>
  );
}
