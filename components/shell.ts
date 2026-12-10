/**
 * Shared page gutters: the header, the console, the report and the landing all align to them. The layout fills
 * the screen up to 1920px, then centres, so ultrawide monitors don't stretch it; text blocks also cap their own measure.
 */
export const SHELL = "mx-auto w-full max-w-[120rem] px-4 sm:px-6 lg:px-10 2xl:px-14";

/** Where the report strip docks under the header bar once it scrolls out of view. */
export const TOP_DOCK_ID = "top-dock";

/** Focus ring used by every custom control. */
export const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600";

/** The one solid action per state. */
export const PRIMARY = `rounded-xl bg-violet-600 font-medium text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50 ${FOCUS}`;

/** Outline action for everything that isn't the next step. */
export const SECONDARY = `rounded-xl border border-zinc-300 bg-white font-medium text-zinc-900 transition hover:border-zinc-500 disabled:cursor-not-allowed disabled:opacity-50 ${FOCUS}`;

/** White instrument surface shared by the console, the report strip and the report sheet. */
export const SURFACE = "rounded-[28px] border border-zinc-300/70 bg-white shadow-[0_1px_0_oklch(0.84_0.02_254)]";

/** Tinted, dotted bay the radar sits in. */
export const BAY = "bg-chart [background-image:radial-gradient(oklch(0.84_0.02_254)_1px,transparent_1px)] [background-size:18px_18px]";
