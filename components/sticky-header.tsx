"use client";

import { useSyncExternalStore } from "react";
import { SHELL, TOP_DOCK_ID } from "./shell";

function onScroll(callback: () => void) {
  window.addEventListener("scroll", callback, { passive: true });
  return () => window.removeEventListener("scroll", callback);
}

/**
 * The pinned top region: the header bar, and under it a dock the report strip portals into once it scrolls away.
 * The dock hangs below the bar (absolute), so docking never changes the page's flow height. The bar only draws
 * its bottom edge once the page has scrolled under it. z-50 keeps its popovers (Connect MCP) above the chat dock.
 */
export function StickyHeader({ children }: { children: React.ReactNode }) {
  const scrolled = useSyncExternalStore(onScroll, () => window.scrollY > 2, () => false);
  return (
    <header data-top-bar className="sticky top-0 z-50">
      <div
        data-scrolled={scrolled || undefined}
        className="relative z-10 border-b border-transparent bg-chart transition-[border-color,box-shadow] duration-200 data-scrolled:border-zinc-300/80 data-scrolled:shadow-[0_8px_24px_-20px_oklch(0.235_0.06_266/0.5)]"
      >
        <div className={`${SHELL} flex h-14 items-center justify-between gap-4 sm:h-16`}>{children}</div>
      </div>
      <div id={TOP_DOCK_ID} className="absolute inset-x-0 top-full" />
    </header>
  );
}
