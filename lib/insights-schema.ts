import { z } from "zod";
import type { TraceStep } from "./trace";

const httpUrl = z.string().regex(/^https?:\/\//i, "Must be an http(s) URL");

const sourced = {
  sourceUrl: httpUrl.describe("URL of the page this came from. Must be a page you actually read."),
  date: z.string().optional().describe("Date as written on the page, e.g. 'December 7, 2026'. Omit if unknown."),
};

export const insightsSchema = z.object({
  headline: z.string().describe("One sentence: the most important thing this competitor is doing right now."),
  newFeatures: z
    .array(
      z.object({
        title: z.string(),
        summary: z.string().describe("One or two sentences on what it does and who it is for."),
        ...sourced,
      }),
    )
    .describe("Newest product releases and features, newest first. Up to 6."),
  pricing: z.object({
    summary: z.string().describe("How they charge, in one or two sentences. Say 'Not found' if no pricing page was read."),
    plans: z
      .array(z.object({ name: z.string(), price: z.string(), notes: z.string().optional() }))
      .describe("Plans and prices exactly as listed."),
    changes: z
      .array(z.string())
      .describe("Pricing changes announced in changelog or news, or differences from the previous snapshot. Empty if none."),
    sourceUrl: httpUrl.optional(),
  }),
  bigNews: z
    .array(
      z.object({
        title: z.string(),
        summary: z.string(),
        kind: z.enum(["funding", "acquisition", "partnership", "launch", "leadership", "security", "other"]),
        ...sourced,
      }),
    )
    .describe("Company-level news: funding, acquisitions, partnerships, major launches, incidents. Up to 5."),
  watchItems: z
    .array(z.string())
    .describe("Short notes on what to keep an eye on, e.g. a direction they are moving in. Up to 4."),
});

export type Insights = z.infer<typeof insightsSchema>;

/** Events the insights route streams to the browser as newline-delimited JSON. */
export type InsightsEvent =
  | { type: "step"; step: TraceStep }
  | { type: "done"; insights: Insights; previousSnapshotAt?: string; cachedAt?: number }
  | { type: "error"; error: string };
