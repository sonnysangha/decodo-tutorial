export type ToolName = "search" | "google_search" | "map" | "scrape" | "crawl" | "ai";

export type TraceStep = {
  id: number;
  tool: ToolName;
  /** Which stage of the pipeline the call belongs to, used to lay out the diagram. */
  stage: "competitors" | "site" | "map" | "research" | "crawl" | "scrape" | "summarize";
  /** Query, URL or model that was called. */
  target: string;
  /** Milliseconds from the start of the run. */
  startMs: number;
  durationMs: number;
  ok: boolean;
  /** Short result, e.g. "500 URLs" or "6 pages". */
  result: string;
};

/** Records every tool call in a run so the UI can draw what happened. */
export class Trace {
  readonly steps: TraceStep[] = [];
  private readonly t0 = Date.now();
  private nextId = 1;

  async run<T>(
    tool: ToolName,
    stage: TraceStep["stage"],
    target: string,
    fn: () => Promise<T>,
    describe: (value: T) => string,
  ): Promise<T> {
    const start = Date.now();
    const step: TraceStep = {
      id: this.nextId++,
      tool,
      stage,
      target,
      startMs: start - this.t0,
      durationMs: 0,
      ok: true,
      result: "",
    };
    this.steps.push(step);
    try {
      const value = await fn();
      step.result = describe(value);
      return value;
    } catch (err) {
      step.ok = false;
      step.result = err instanceof Error ? err.message.slice(0, 120) : "failed";
      throw err;
    } finally {
      step.durationMs = Date.now() - start;
    }
  }
}
