import "server-only";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

// One-hour cache so repeat searches reuse earlier Decodo and eve results.
// On Vercel it uses the Runtime Cache (shared across function instances in a region);
// locally it writes JSON files to .data/cache so results survive dev-server restarts.
export const CACHE_TTL_MS = 60 * 60 * 1000;

type Entry<T> = { at: number; value: T };

const onVercel = Boolean(process.env.VERCEL);
const DIR = path.join(process.cwd(), ".data", "cache");

function hashKey(namespace: string, key: string) {
  return `${namespace}-${createHash("sha256").update(key.trim().toLowerCase()).digest("hex").slice(0, 32)}`;
}

async function runtimeCache() {
  const { getCache } = await import("@vercel/functions");
  return getCache({ namespace: "decodo-tracker" });
}

async function readEntry<T>(id: string): Promise<Entry<T> | null> {
  if (onVercel) return ((await (await runtimeCache()).get(id)) as Entry<T> | null) ?? null;
  try {
    return JSON.parse(await readFile(path.join(DIR, `${id}.json`), "utf8")) as Entry<T>;
  } catch {
    return null;
  }
}

async function writeEntry<T>(id: string, entry: Entry<T>, ttlMs: number) {
  if (onVercel) {
    await (await runtimeCache()).set(id, entry, { ttl: Math.ceil(ttlMs / 1000), name: id });
    return;
  }
  await mkdir(DIR, { recursive: true });
  await writeFile(path.join(DIR, `${id}.json`), JSON.stringify(entry));
}

/** Returns the cached value and when it was stored, or null if missing or older than the TTL. */
export async function readCache<T>(namespace: string, key: string, ttlMs = CACHE_TTL_MS): Promise<{ value: T; at: number } | null> {
  try {
    const entry = await readEntry<T>(hashKey(namespace, key));
    return entry && Date.now() - entry.at < ttlMs ? entry : null;
  } catch {
    return null;
  }
}

export async function writeCache<T>(namespace: string, key: string, value: T, ttlMs = CACHE_TTL_MS) {
  await writeEntry(hashKey(namespace, key), { at: Date.now(), value }, ttlMs);
}
