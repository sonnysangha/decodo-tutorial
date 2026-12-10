import "server-only";
import { readCache, writeCache } from "./cache";
import { discoverPages, findCompetitors, type DiscoverResult, type FindCompetitorsResult } from "./discover";
import { Trace, type TraceStep } from "./trace";

// Cache-backed lookups shared by the web app's API routes and the MCP tools, so a company looked
// up in one place comes back instantly in the other (for an hour).

export type CachedCompetitors = FindCompetitorsResult & { trace: TraceStep[]; cachedAt?: number };
export type CachedDiscovery = DiscoverResult & { trace: TraceStep[]; cachedAt?: number };

export async function competitorsFor(company: string, refresh = false): Promise<CachedCompetitors> {
  if (!refresh) {
    const hit = await readCache<CachedCompetitors>("competitors", company);
    if (hit) return { ...hit.value, cachedAt: hit.at };
  }
  const trace = new Trace();
  const result = { ...(await findCompetitors(company, trace)), trace: trace.steps };
  await writeCache("competitors", company, result).catch(() => {});
  return result;
}

export async function discoveryFor(name: string, domain?: string, refresh = false): Promise<CachedDiscovery> {
  const key = `${name}|${domain ?? ""}`;
  if (!refresh) {
    const hit = await readCache<CachedDiscovery>("discover", key);
    if (hit) return { ...hit.value, cachedAt: hit.at };
  }
  const trace = new Trace();
  const result = { ...(await discoverPages(name, domain || undefined, trace)), trace: trace.steps };
  await writeCache("discover", key, result).catch(() => {});
  return result;
}
