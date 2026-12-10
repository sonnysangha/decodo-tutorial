"use client";

function minutesAgo(at: number) {
  const mins = Math.max(0, Math.round((Date.now() - at) / 60_000));
  return mins < 1 ? "just now" : `${mins} min ago`;
}

/** Shown when a result came from the one-hour cache, with a way to force a fresh run. */
export function CachedNote({ at, onRefresh, label = "Refresh" }: { at: number; onRefresh: () => void; label?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-700">Cached {minutesAgo(at)}</span>
      <button
        type="button"
        onClick={onRefresh}
        className="rounded font-medium text-zinc-700 underline underline-offset-2 hover:text-zinc-950 focus-visible:outline-2 focus-visible:outline-violet-600 dark:text-zinc-300"
      >
        {label}
      </button>
    </span>
  );
}

export function ErrorNote({ message }: { message: string }) {
  return (
    <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/50 dark:text-red-300">
      {message}
    </p>
  );
}
