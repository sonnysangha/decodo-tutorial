import type { DiscoverResult as DiscoverData, FindCompetitorsResult as FindData } from "./discover";
import type { Insights } from "./insights-schema";
import type { TraceStep } from "./trace";

// cachedAt is set when the server answered from its one-hour cache.
export type DiscoverResult = DiscoverData & { trace: TraceStep[]; cachedAt?: number };
export type FindCompetitorsResult = FindData & { trace: TraceStep[]; cachedAt?: number };

export type Discovery =
  | { status: "loading" }
  | { status: "error"; error: string }
  | { status: "done"; data: DiscoverResult };

export type InsightsState = {
  status: "running" | "done" | "error";
  steps: TraceStep[];
  insights?: Insights;
  previousSnapshotAt?: string;
  cachedAt?: number;
  error?: string;
};
