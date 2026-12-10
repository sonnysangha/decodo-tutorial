import { Show, SignInButton, UserButton } from "@clerk/nextjs";
import Link from "next/link";
import { Suspense } from "react";
import { McpConnect } from "./mcp-connect";
import { RadarGlyph } from "./radar";
import { StickyHeader } from "./sticky-header";

/** Page header, pinned to the top: the Rival Radar wordmark, the MCP connection panel and the Clerk account button. */
export function TopBar() {
  return (
    <StickyHeader>
      <Link href="/" className="flex items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-600">
        <RadarGlyph />
        <span className="font-display text-lg font-bold tracking-tight">Rival Radar</span>
      </Link>
      <div className="flex items-center gap-2">
        <McpConnect />
        <Suspense>
          <Show when="signed-in">
            <UserButton />
          </Show>
          <Show when="signed-out">
            <SignInButton mode="modal">
              <button
                type="button"
                className="rounded-full bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600"
              >
                Sign in
              </button>
            </SignInButton>
          </Show>
        </Suspense>
      </div>
    </StickyHeader>
  );
}
