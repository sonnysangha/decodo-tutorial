import type { ToolName, TraceStep } from "@/lib/trace";

type Stage = TraceStep["stage"];

const STAGES: { id: Stage; label: string; hint: string }[] = [
  { id: "competitors", label: "Find competitors", hint: "search" },
  { id: "site", label: "Find official site", hint: "google_search + search" },
  { id: "map", label: "Map pages", hint: "map" },
  { id: "research", label: "Search the web", hint: "agent · search" },
  { id: "crawl", label: "Crawl sections", hint: "crawl" },
  { id: "scrape", label: "Scrape pages", hint: "scrape" },
  { id: "summarize", label: "Write insights", hint: "eve agent" },
];

const TOOL_LABEL: Record<ToolName, string> = {
  search: "Search",
  google_search: "Search",
  map: "Map",
  scrape: "Scrape",
  crawl: "Crawl",
  ai: "Agent",
};

export function ToolIcon({ tool, className = "size-4" }: { tool: ToolName; className?: string }) {
  const common = { className, fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, viewBox: "0 0 24 24", "aria-hidden": true };
  switch (tool) {
    case "search":
    case "google_search":
      return (
        <svg {...common}>
          <circle cx="11" cy="11" r="6.5" />
          <path d="m20 20-4.2-4.2" />
        </svg>
      );
    case "map":
      return (
        <svg {...common}>
          <circle cx="6" cy="5" r="1.8" />
          <circle cx="17" cy="12" r="1.8" />
          <circle cx="17" cy="19" r="1.8" />
          <path d="M6 7v10a2 2 0 0 0 2 2h7M6 10a2 2 0 0 0 2 2h7" />
        </svg>
      );
    case "crawl":
      return (
        <svg {...common}>
          <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
          <path d="M3.5 9h17" />
        </svg>
      );
    case "scrape":
      return (
        <svg {...common}>
          <path d="M9 7.5a3 3 0 0 1 6 0" />
          <rect x="7" y="8" width="10" height="11" rx="5" />
          <path d="M12 11v8M4 10l3 1.5M20 10l-3 1.5M4 15h3M17 15h3M5 20l2.5-2M19 20l-2.5-2M9.5 4 10.5 5.5M14.5 4l-1 1.5" />
        </svg>
      );
    case "ai":
      return (
        <svg {...common}>
          <path d="M12 3.5 13.8 9a2 2 0 0 0 1.2 1.2l5.5 1.8-5.5 1.8a2 2 0 0 0-1.2 1.2L12 20.5 10.2 15a2 2 0 0 0-1.2-1.2L3.5 12 9 10.2A2 2 0 0 0 10.2 9z" />
        </svg>
      );
  }
}

function seconds(ms: number) {
  return ms >= 10_000 ? `${Math.round(ms / 1000)}s` : `${(ms / 1000).toFixed(1)}s`;
}

function shortTarget(target: string) {
  return target.replace(/^https?:\/\/(www\.)?/, "");
}

/** Decodo-style tool chips with call counts. */
export function ToolTally({ steps }: { steps: TraceStep[] }) {
  const tools: ToolName[] = ["scrape", "search", "map", "crawl", "ai"];
  const count = (tool: ToolName) =>
    steps.filter((s) => s.tool === tool || (tool === "search" && s.tool === "google_search")).length;
  return (
    <div className="inline-flex flex-wrap gap-1.5 rounded-xl bg-zinc-100 p-1.5 dark:bg-zinc-800/70">
      {tools.map((tool) => {
        const n = count(tool);
        return (
          <span
            key={tool}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-sm ${
              n
                ? "border-violet-300 bg-violet-50 text-violet-900 dark:border-violet-700 dark:bg-violet-950/60 dark:text-violet-200"
                : "border-zinc-200 bg-white text-zinc-400 dark:border-zinc-700 dark:bg-zinc-900"
            }`}
          >
            <ToolIcon tool={tool} className={`size-4 ${n ? "text-violet-600 dark:text-violet-300" : ""}`} />
            {TOOL_LABEL[tool]}
            <span className="font-mono text-xs tabular-nums">{n}</span>
          </span>
        );
      })}
    </div>
  );
}

/**
 * Pipeline diagram: one column per stage, each call as a node, arrows between stages. Below xl the stages keep a
 * readable width and the row scrolls; from xl they share the width (targets truncate) so every stage is on screen.
 * Each stage is only as tall as its own calls.
 */
export function ToolDiagram({ steps, title = "Tool calls" }: { steps: TraceStep[]; title?: string }) {
  const stages = STAGES.filter((stage) => steps.some((s) => s.stage === stage.id));
  if (stages.length === 0) return null;
  const total = Math.max(...steps.map((s) => s.startMs + s.durationMs));

  return (
    <figure className="rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
      <figcaption className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <span className="text-sm font-medium">
          {title}
          <span className="ml-2 font-mono text-xs font-normal text-zinc-500">
            {steps.length} calls · {seconds(total)}
          </span>
        </span>
        <ToolTally steps={steps} />
      </figcaption>

      <ol className="flex items-start gap-0 overflow-x-auto pb-1">
        {stages.map((stage, i) => {
          const calls = steps.filter((s) => s.stage === stage.id);
          return (
            <li key={stage.id} className="flex flex-1 items-start xl:min-w-0">
              {i > 0 && (
                <div className="flex h-10 w-8 shrink-0 items-center justify-center text-zinc-300 xl:w-5 2xl:w-8 dark:text-zinc-600" aria-hidden>
                  <svg viewBox="0 0 32 12" className="w-full">
                    <path d="M0 6h28m-5-4 5 4-5 4" fill="none" stroke="currentColor" strokeWidth="1.5" />
                  </svg>
                </div>
              )}
              <div className="flex w-52 min-w-52 flex-1 flex-col rounded-lg bg-zinc-50 p-2 xl:w-auto xl:min-w-0 dark:bg-zinc-900">
                <div className="mb-2 px-1">
                  <p className="truncate text-xs font-semibold">{stage.label}</p>
                  <p className="truncate font-mono text-[10px] text-zinc-500">{stage.hint}</p>
                </div>
                {/* Long stages (one scrape per page) split into two columns on the widest screens. */}
                <ul className={`space-y-1.5 ${calls.length > 6 ? "3xl:grid 3xl:grid-cols-2 3xl:gap-1.5 3xl:space-y-0" : ""}`}>
                  {calls.map((call) => (
                    <li
                      key={call.id}
                      title={`${call.target}\n${call.result}`}
                      className={`rounded-md border bg-white px-2 py-1.5 dark:bg-zinc-950 ${
                        call.ok ? "border-zinc-200 dark:border-zinc-800" : "border-red-300 dark:border-red-900"
                      }`}
                    >
                      <div className="flex items-center gap-1.5">
                        <ToolIcon tool={call.tool} className="size-3.5 shrink-0 text-violet-600 dark:text-violet-300" />
                        <span className="min-w-0 truncate font-mono text-[11px]">{shortTarget(call.target)}</span>
                      </div>
                      <div className="mt-0.5 flex justify-between gap-2 text-[10px] text-zinc-500">
                        <span className={`truncate ${call.ok ? "" : "text-red-600 dark:text-red-400"}`}>
                          {call.durationMs === 0 && call.ok ? "running…" : call.result}
                        </span>
                        <span className="shrink-0 font-mono">{seconds(call.durationMs)}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </li>
          );
        })}
      </ol>
    </figure>
  );
}
