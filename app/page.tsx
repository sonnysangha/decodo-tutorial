import { SignInButton, SignOutButton } from "@clerk/nextjs";
import { auth } from "@clerk/nextjs/server";
import { connection } from "next/server";
import { io } from "next/cache";
import { Suspense } from "react";
import { Radar, type Blip } from "@/components/radar";
import { BAY, PRIMARY, SECONDARY, SHELL } from "@/components/shell";
import { TopBar } from "@/components/top-bar";
import { Tracker } from "@/components/tracker";
import { isAllowedUser } from "@/lib/access";

// Example contacts for the landing scope: a real-looking read of one company's rivals.
const DEMO_BLIPS: Blip[] = [
  { name: "Jira", strength: 14, selected: true },
  { name: "Asana", strength: 12, selected: true },
  { name: "ClickUp", strength: 11, selected: true },
  { name: "Monday.com", strength: 9, selected: true },
  { name: "Notion", strength: 8, selected: false },
  { name: "Shortcut", strength: 7, selected: true },
  { name: "GitHub Issues", strength: 6, selected: false },
  { name: "Height", strength: 4, selected: true },
  { name: "Plane", strength: 3, selected: false },
];

const STEPS = [
  { title: "Find competitors", body: "Decodo search collects every rival named in “alternatives” and “competitors” results." },
  { title: "Pick who to track", body: "The most-mentioned sit closest to the middle. Keep them, swap them or add your own." },
  { title: "Read the report", body: "An eve agent reads their changelogs, pricing and news into one report you can chat with." },
];

/**
 * The landing console: pitch and call to action on the left, an example scope in the bay on the right, and the
 * three steps as a band across the bottom of both.
 */
function Hero({ children }: { children: React.ReactNode }) {
  return (
    <div className={`${SHELL} pt-6 pb-16 sm:pt-8`}>
      <section className="grid overflow-hidden rounded-[28px] border border-zinc-300/70 bg-white shadow-[0_1px_0_oklch(0.84_0.02_254),0_32px_64px_-48px_oklch(0.235_0.06_266/0.45)] lg:grid-cols-2 2xl:grid-cols-[minmax(0,7fr)_minmax(0,6fr)]">
        <div className="flex min-w-0 flex-col justify-center p-6 sm:p-10 lg:p-14 3xl:px-20">
          <h1 className="max-w-[14ch] text-5xl leading-[1.02] font-bold tracking-tight sm:text-6xl xl:text-7xl 3xl:text-[clamp(6rem,4.8vw,8rem)]">
            See what your rivals are shipping.
          </h1>
          {children}
        </div>

        <div className={`flex flex-col border-t border-zinc-200 p-6 sm:p-8 lg:border-t-0 lg:border-l ${BAY}`}>
          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="font-medium text-zinc-800">Example: rivals of Linear</span>
            <span className="inline-flex items-center gap-2 text-zinc-500">
              <span className="size-2.5 rounded-full bg-contact ring-2 ring-white" aria-hidden="true" />
              Tracking {DEMO_BLIPS.filter((b) => b.selected).length}
            </span>
          </div>
          <div className="flex flex-1 items-center justify-center py-6">
            <Radar
              center="Linear"
              blips={DEMO_BLIPS}
              flat
              className="max-w-[320px] sm:max-w-[460px] xl:max-w-[520px] 2xl:max-w-[580px] 3xl:max-w-[min(720px,34vw)]"
            />
          </div>
          <p className="text-xs text-zinc-600">Closer to the middle means more search results mention them.</p>
        </div>

        <ol className="grid gap-6 border-t border-zinc-200 p-6 sm:grid-cols-3 sm:gap-10 sm:p-10 lg:col-span-2 lg:px-14 3xl:px-20">
          {STEPS.map((s, i) => (
            <li key={s.title} className="flex gap-4">
              <span className="grid size-7 shrink-0 place-items-center rounded-full border-2 border-violet-600 text-xs font-bold text-violet-700 tabular-nums">
                {i + 1}
              </span>
              <div className="min-w-0">
                <p className="mt-0.5 font-display font-semibold tracking-tight">{s.title}</p>
                <p className="mt-1 max-w-[46ch] text-sm leading-relaxed text-zinc-600">{s.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

/** Signed out → landing page. Signed in and on the Clerk allowlist → the tracker. Anyone else → private notice. */
async function Gate() {
  // Per-request: the access check reads the current time and the signed-in user.
  await connection();
  const { userId } = await auth();
  if (!userId) {
    return (
      <Hero>
        <p className="mt-6 max-w-[52ch] text-lg leading-relaxed text-pretty text-zinc-600 3xl:text-xl">
          Enter a company. Rival Radar finds its competitors with Decodo search, maps their sites, and has an eve agent
          read their changelogs, pricing and news into one report you can filter and chat with.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
          <SignInButton mode="modal">
            <button type="button" className={`${PRIMARY} px-6 py-3`}>
              Sign in to start tracking
            </button>
          </SignInButton>
          <p className="text-sm text-zinc-500">Private beta. New sign-ups join a waitlist.</p>
        </div>
      </Hero>
    );
  }
  // The allowlist check keeps a short in-memory cache keyed on Date.now(), so it must run at request time.
  await io();
  if (await isAllowedUser(userId)) return <Tracker />;
  return (
    <Hero>
      <p className="mt-6 max-w-[52ch] text-lg leading-relaxed text-pretty text-zinc-600 3xl:text-xl">
        Rival Radar is private. You&apos;re signed in, but your account isn&apos;t on the access list yet.
      </p>
      <SignOutButton>
        <button type="button" className={`${SECONDARY} mt-8 w-fit px-6 py-3`}>
          Sign out
        </button>
      </SignOutButton>
    </Hero>
  );
}

export default function Home() {
  return (
    <main className="relative flex-1 overflow-x-clip">
      <TopBar />
      <Suspense>
        <Gate />
      </Suspense>
    </main>
  );
}
