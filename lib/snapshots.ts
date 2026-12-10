import "server-only";
import { readCache, writeCache } from "./cache";
import type { Insights } from "./insights-schema";

// Pricing snapshots let the next run spot pricing changes. Stored through the same cache layer
// with a 30-day TTL (Vercel Runtime Cache in production, local files in development). Runtime Cache
// can evict entries early, so for guaranteed history swap in a database.
const SNAPSHOT_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export type Snapshot = { at: string; pricing: Insights["pricing"] };

export async function readSnapshot(domain: string): Promise<Snapshot | null> {
  const hit = await readCache<Snapshot>("snapshot", domain, SNAPSHOT_TTL_MS);
  return hit?.value ?? null;
}

export async function writeSnapshot(domain: string, data: Omit<Snapshot, "at">) {
  await writeCache("snapshot", domain, { at: new Date().toISOString(), ...data }, SNAPSHOT_TTL_MS);
}
