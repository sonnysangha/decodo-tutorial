# Rival Radar — AI Competitor Tracker with Decodo, Vercel eve & Clerk

[![Decodo](https://img.shields.io/badge/Decodo-Web%20Data%20API-7c3aed)](https://decodo.com/web-data-api?utm_medium=influencer&utm_source=Sonny+Sangha&promoter_id=16090209&fpr=sonny-ff57c7)
[![Vercel eve](https://img.shields.io/badge/Vercel-eve%20agent-000000?logo=vercel)](https://eve.dev/docs)
[![Clerk](https://img.shields.io/badge/Clerk-Auth%20%2B%20MCP%20OAuth-6c47ff?logo=clerk)](https://go.clerk.com/sonny)
[![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs)](https://nextjs.org)
[![AI SDK](https://img.shields.io/badge/AI%20SDK-7-000000?logo=vercel)](https://ai-sdk.dev)
[![MCP](https://img.shields.io/badge/MCP-Streamable%20HTTP-0ea5e9)](https://modelcontextprotocol.io)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-38bdf8?logo=tailwindcss)](https://tailwindcss.com)

**Type a company. Get a briefing on everyone it competes with.** The app searches the web for your competitors, maps every public page on their sites, then hands the important ones (changelogs, pricing, news) to an AI analyst that scrapes and crawls them and writes one sourced report: what they shipped, what they charge, and what changed. Then you chat with it, or plug it into Claude Code and Cursor over MCP.

[**Get started →**](#-quick-start) · [**Sign up to Decodo (free plan) →**](https://decodo.com/web-data-api?utm_medium=influencer&utm_source=Sonny+Sangha&promoter_id=16090209&fpr=sonny-ff57c7) · [**Get started with Clerk →**](https://go.clerk.com/sonny) · [**Join the free AI Community →**](https://www.papareact.com/ztoh-form)

![The combined competitor report: headlines, new features from every competitor in date order, big news and a pricing comparison, filterable by company](docs/assets/report.jpg)

> **Who is this for?**
> Founders, PMs and developers who want to know what competitors are shipping without reading ten changelogs a week, and anyone who wants a real-world example of an AI agent reading the live web.

> **What makes it different?**
> Every insight links to the page it came from. The web data comes from **Decodo's Web Data API**, so JavaScript-heavy sites, anti-bot walls and geo-restrictions are Decodo's problem, not yours. The same agent you chat with is also an **MCP server** secured with Clerk OAuth.

> **Under the hood**
> Next.js 16 · Vercel eve 1.10 · AI SDK 7 · AI Gateway (Claude Sonnet 5.5) · Decodo Web Data API (search · map · scrape · crawl) · Clerk · Vercel Runtime Cache · Tailwind 4

---

## 👇🏼 DO THIS Before You Get Started

1️⃣ Sign up to Decodo — free plan, up to 10,000 requests a month, no credit card required 👉 **[decodo.com/web-data-api](https://decodo.com/web-data-api?utm_medium=influencer&utm_source=Sonny+Sangha&promoter_id=16090209&fpr=sonny-ff57c7)**

2️⃣ Sign up to Clerk 👉 **[https://go.clerk.com/sonny](https://go.clerk.com/sonny)**

3️⃣ Join my new AI Community for FREE! 👉 **[https://www.papareact.com/ztoh-form](https://www.papareact.com/ztoh-form)**

| Service | What it does in this build | Sign up |
| --- | --- | --- |
| **Decodo** | All web data. Searches for competitors, maps their sites, scrapes pricing pages, crawls changelogs, renders JavaScript-heavy pages. One API key covers all of it. | **[Create a free Decodo account →](https://decodo.com/web-data-api?utm_medium=influencer&utm_source=Sonny+Sangha&promoter_id=16090209&fpr=sonny-ff57c7)** |
| **Clerk** | Sign-in for the web app, user auth for the agent chat, and the OAuth server that lets Claude Code and Cursor connect to the MCP endpoint. | **[Create a free Clerk account →](https://go.clerk.com/sonny)** |
| **Vercel** | Hosting, the eve agent runtime, AI Gateway for the model, and Runtime Cache for the one-hour result cache. | [vercel.com](https://vercel.com) |

> 💡 Decodo's free plan includes **up to 10,000 requests a month, no credit card required**, which is plenty to run this demo many times. A full report for one competitor uses roughly 10 to 15 requests.

---

## ⚡ Quick Start

The short version. Every step is explained in [Run It Yourself](#-run-it-yourself).

```bash
# 1. Get the code (Node.js 24+)
git clone https://github.com/sonnysangha/decodo-tutorial.git
cd decodo-tutorial
npm install
cp .env.example .env.local

# 2. Decodo: sign up (free plan) with the link at the top, then paste your API key from
#    https://dashboard.decodo.com/web-data/playground
#    into DECODO_AUTH_TOKEN in .env.local

# 3. Clerk: create an app and pull its keys into .env.local
npx -y clerk@latest auth login
npx -y clerk@latest apps create "Rival Radar"      # note the app_... id it prints
npx -y clerk@latest link --app <app_id>
npx -y clerk@latest env pull

# 4. Clerk: make it private to you (waitlist sign-up + allowlist your email)
npx -y clerk@latest config patch --json '{"auth_access_control":{"sign_up_mode":"waitlist"}}'
npx -y clerk@latest api /allowlist_identifiers -d '{"identifier":"you@example.com","notify":false}'
npx -y clerk@latest api /instance/oauth_application_settings -X PATCH -d '{"dynamic_oauth_client_registration":true}'

# 5. Vercel AI Gateway token for the agent's model (needs the Vercel CLI: npm i -g vercel)
vercel link
npm run oidc:refresh

# 6. Run it
npm run dev
```

Open http://localhost:3000, sign in with the email you allowlisted, type a company (try **Clerk**) and hit **Discover pages**.

> ⚠️ Waitlist mode blocks self sign-up, including yours. Sign up **before** step 4, or invite yourself: `npx -y clerk@latest api /invitations -d '{"email_address":"you@example.com"}'`.

---

## 🧭 Inside This README

- [Quick Start](#-quick-start)
- [What Is Rival Radar?](#-what-is-rival-radar)
- [Features](#-features)
- [Decodo, Explained for Beginners](#-decodo-explained-for-beginners)
- [How It Works](#-how-it-works)
- [The eve Analyst Agent](#-the-eve-analyst-agent)
- [Auth & the MCP Server](#-auth--the-mcp-server)
- [Run It Yourself](#-run-it-yourself)
- [Deployment](#-deployment)
- [Troubleshooting](#-troubleshooting)
- [Take It Further](#-take-it-further)
- [Quick Reference](#-quick-reference)

---

## 🤔 What Is Rival Radar?

Competitor research is mostly reading. Changelogs, pricing pages, blogs, press releases, release notes on a docs subdomain you didn't know existed. Rival Radar does the reading for you.

**As a user, you can:**

- Type any company (say, **Clerk**) and get a ranked list of its competitors pulled from live search results
- Pick the ones you care about and get **one combined report**: headlines, newest features in date order, big news, a pricing comparison table, and what to keep an eye on
- **Filter** the whole report to a single company with one click
- **Chat** with the analyst about all companies at once ("who is moving fastest on AI agents?") or one at a time ("any hidden limits on their pricing page?")
- See a **diagram of every tool call** the run made: which searches, maps, scrapes and crawls happened, how long each took, and what came back
- Connect the analyst to **Claude Code, Cursor or VS Code** as an MCP server

**As a developer, you get:**

- A complete, working example of the **Decodo Web Data API** used four ways: search, map, scrape (including JavaScript rendering) and async crawl
- A **Vercel eve** agent with typed tools, structured output, streamed tool calls, and an MCP channel
- **Clerk** protecting the app, the API routes, the agent chat, and the MCP server (OAuth with dynamic client registration)
- Patterns for **cost control**: map before you scrape, a one-hour cache, scoped maps, and an agent budget

---

## ✨ Features

### 🔍 Discovery
- 🧭 **Competitor discovery** — Two Decodo searches ("X competitors", "X alternatives") are parsed into a ranked list of names, scored by how many independent results mention them.
- 🌐 **Official-site finder** — Decodo's parsed Google results resolve each competitor to its real domain, with a "best guess" flag when no result matches the name.
- 🔁 **Search fallback** — Some sites (google.com, for example) refuse mapping. Then the app finds their changelog, pricing, blog and careers pages through Decodo Google searches instead, keeping only the company's own sites (e.g. `gemini.google`, `workspace.google.com`).
- 🗺️ **Site mapping** — Decodo `map` lists the URLs it discovers on a competitor's site and subdomains (`docs.`, `status.`, `trust.`...) from sitemaps and links, without downloading the pages.
- 🗂️ **Page classification** — URLs are grouped into changelog, news, pricing, docs, help, careers, security, status, customers, events and legal. Dates are read from URLs, and language copies (`/fr/`, `/ar-SA/`) are de-duplicated.

### 🧠 Insights
- 🤖 **eve analyst agent** — Reads the pages that matter with Decodo `scrape` and `crawl`, and returns typed insights: headline, new features, pricing plans, pricing changes, big news, and watch items. Every item has a source URL.
- 💸 **Pricing change detection** — Each run saves a pricing snapshot. The next run compares against it and calls out what changed.
- 🧾 **One combined report** — Every competitor in one view, sorted by date, with a company filter on every section.

### 💬 Chat & MCP
- 💬 **Docked chat** — Pinned to the bottom of the screen, built with shadcn/ui AI Elements. Chat across all companies or one; replies stream as Markdown with tables, each Decodo call shows as a live step ("Reading workos.com/pricing"), and typing dots show while the analyst thinks.
- 🔌 **MCP server** — `/eve/v1/mcp` gives Claude Code, Cursor or VS Code simple tools like `competitor_updates("WorkOS")` and `competitor_pricing("Logto")`, plus the raw Decodo tools. Secured with Clerk OAuth.
- 📊 **Tool-call diagram** — A live pipeline view of every Decodo and agent call, styled after Decodo's Scrape / Search / Map / Crawl tabs.

### ⚡ Production touches
- ⏱️ **One-hour cache** — Search the same company again within the hour and results come back in milliseconds (Vercel Runtime Cache in production, local files in development).
- 🔐 **Private by default** — Clerk waitlist mode plus the Clerk allowlist decide who gets in, for the page, the API routes, the agent chat and MCP.
- 🛡️ **Safe by default** — The agent has no shell or file tools, only Decodo. Links from the model are restricted to `http(s)`. Server-to-server calls only go to allow-listed origins.

---

## 🧠 Decodo, Explained for Beginners

This is the heart of the build. If you learn one thing from this repo, make it this section.

### The problem it solves

Getting data off the web sounds simple: `fetch(url)`. In practice:

- Half of modern sites build their content with JavaScript, so `fetch` gets an empty shell.
- Sites rate-limit, block datacenter IPs, and throw CAPTCHAs at anything that looks like a bot.
- Search engines don't give you an API for their results page.
- Finding *which* pages exist on a site means writing a crawler, handling sitemaps, robots, loops and duplicates.

The old way is a pile of proxies, headless browsers, retry logic and HTML parsers that break every few weeks.

**Decodo flips this.** It's a Web Data API: you send a URL (or a query), Decodo deals with proxies, browsers, anti-bot and retries, and you get back clean Markdown or JSON. One API key, four building blocks.

### Part 1 — The Web Data API in one table

| Endpoint | What you send | What you get | How this app uses it |
| --- | --- | --- | --- |
| `POST /v1/search` | A query | Ranked results (title, link, description) | Find competitors, find changelogs, find outside news |
| `POST /v1/map` | A site URL, optional path filters | The URLs it discovers (sitemap + links), without fetching them | Discover changelogs, pricing, blogs, docs subdomains |
| `POST /v1/scrape` | A URL (or a `target` like `google_search`) | The page as Markdown, or parsed JSON | Read pricing pages, changelog indexes, announcements |
| `POST /v1/crawl` | A start URL, limit, path filters | Several pages as Markdown (async) | Read the newest changelog entries in full |

All four live at `https://data.decodo.com/v1` and use the same header: `Authorization: Bearer <your API key>`.

### Part 2 — The whole client is ~100 lines

From [`lib/decodo.ts`](lib/decodo.ts), this is everything the app needs to talk to Decodo:

```ts
const BASE_URL = "https://data.decodo.com/v1";

async function post<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.DECODO_AUTH_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`Decodo ${path} failed (${res.status})`);
  return res.json();
}
```

No proxy pools, no Puppeteer, no HTML parser. Every function below is a thin wrapper around that one call.

### Part 3 — Search: finding competitors

```ts
export async function search(query: string) {
  const data = await post<{ organic?: SearchResult[] }>("/search", { query });
  return data.organic ?? [];
}
```

The app runs `"Clerk competitors"` and `"Clerk alternatives"`, then pulls company names out of the result titles and descriptions ([`lib/competitors.ts`](lib/competitors.ts)). For "Clerk" that returns WorkOS, Auth0, Logto, Descope, Firebase, Frontegg, FusionAuth, Hanko, Kinde and PropelAuth, ranked by how many results mention each one.

**Need the real destination link?** The `/search` endpoint sometimes returns Google redirect links. For finding a company's official site, the app uses the parsed `google_search` scraper target instead, which returns real URLs:

```ts
const data = await post("/scrape", { target: "google_search", query: "Mistral", parse: true });
// data.results[0].content.results.results.organic[0].url → "https://mistral.ai/"
```

### Part 4 — Map: see the whole site before reading any of it

`map` is the secret weapon. It lists a site's URLs (from its sitemap and links) **without downloading the pages**, so it's fast and cheap.

```ts
export async function map(url: string, opts: MapOptions = {}) {
  const data = await post("/map", {
    url,
    limit: opts.limit ?? 300,
    domain_filter: "subdomain",            // include docs.*, status.*, trust.* ...
    select_paths: opts.selectPaths,        // regexes, e.g. ["^/changelog"]
    exclude_paths: opts.excludePaths,      // e.g. non-English locale copies
  });
  return data.results.flatMap((r) => r.content.links.map((l) => l.url));
}
```

One call on Mistral's release notes, scoped with `select_paths: ["^/resources/release-notes/"]`, returned **all 109 release-note URLs**, and 105 of them have the date right in the URL. That's a full changelog history from a single request, no scraping needed.

The app runs two maps per competitor in parallel: a broad one, and one scoped to the sections worth tracking (`/changelog`, `/pricing`, `/blog`, `/careers`, `/security`...), so a huge help centre can't crowd them out. Thin subdomains like `docs.` or `status.` get their own follow-up map.

> 💡 **Map first, scrape second.** Mapping tells you what exists. Then you scrape only the handful of pages that matter. That's the single biggest cost saver in this whole build.

### Part 5 — Scrape: any page as clean Markdown

```ts
export async function scrape(url: string, opts: { render?: boolean } = {}) {
  const data = await post("/scrape", {
    target: "universal",
    url,
    markdown: true,
    ...(opts.render ? { headless: "html" } : {}), // run JavaScript first
  });
  return data.results[0].content; // Markdown
}
```

`markdown: true` means the agent gets readable text instead of raw HTML. `headless: "html"` tells Decodo to render the page in a real browser first. On Descope's docs changelog, a plain scrape returned **1.2k characters** of placeholder text; with rendering it returned **80k characters** of real release notes. The agent decides when to render: if a page comes back empty, it retries with `render: true`.

### Part 6 — Crawl: read a whole section, asynchronously

Crawl is for "read the newest 5 changelog entries in full". It's async: start it, poll it, collect it.

```ts
// 1. Start
const { crawl_id } = await post("/crawl", {
  url: "https://workos.com/changelog",
  limit: 5,
  max_depth: 2,
  select_paths: ["^/changelog"],
});

// 2. Poll until it's no longer pending
await get(`/crawl/${crawl_id}/status`); // { status: "done", completed: 5, ... }

// 3. Read the pages as Markdown
await get(`/crawl/${crawl_id}?type=content`); // { url: [{ url, depth, content }, ...] }
```

### Part 7 — Four ways to use Decodo (pick what fits)

The app calls the HTTP API, but Decodo meets you wherever you work:

| Surface | Best for | Example |
| --- | --- | --- |
| **HTTP API** | Your own app (this repo) | `POST https://data.decodo.com/v1/scrape` |
| **CLI** (`@decodo/cli`) | Terminals and AI coding agents | `decodo scrape https://example.com` · `decodo map https://site.com --limit 100` |
| **MCP server** (Decodo's, at `mcp.decodo.com`) | Claude, Cursor and any MCP client | `https://mcp.decodo.com/mcp` with your API key as a Bearer token |
| **Agent Skills** | Teaching coding agents how to use Decodo well | `decodo-web-scraping`, `decodo-price-monitoring` |

This whole project was prototyped with the Decodo MCP tools in Claude Code (search → map → scrape to verify a real changelog entry) **before a single line of app code was written**. Then the same calls moved into `lib/decodo.ts`.

### Concepts to remember

- One API key, four endpoints: **search, map, scrape, crawl**.
- **Map before you scrape.** It's how you find release notes on a subdomain nobody links to.
- `markdown: true` gives you LLM-ready text. `headless: "html"` handles JavaScript sites.
- Scope everything: `limit`, `select_paths`, `exclude_paths`.
- Crawl is async: start → status → content.

---

## 🔄 How It Works

### Architecture

```mermaid
flowchart LR
  U[Signed-in user] -->|Clerk session| N[Next.js 16 app]
  N -->|/api/competitors| S1[Decodo search]
  N -->|/api/discover| D[Discovery pipeline]
  D --> S2[Decodo google_search + search]
  D --> M[Decodo map x2-5]
  N -->|/api/insights| E[eve analyst agent]
  E -->|tools| T1[scrape]
  E -->|tools| T2[crawl]
  E -->|tools| T3[map]
  E -->|tools| T4[search]
  T1 & T2 & T3 & T4 --> DEC[(Decodo Web Data API)]
  E -->|AI Gateway + Vercel OIDC| LLM[Claude Sonnet 5.5]
  N <--> C[(Runtime Cache, 1 hour)]
  MCP[Claude Code / Cursor] -->|Clerk OAuth| E
```

### One run, start to finish

```mermaid
sequenceDiagram
  participant B as Browser
  participant A as Next.js API
  participant D as Decodo
  participant E as eve agent
  B->>A: "Clerk"
  A->>D: search "Clerk competitors" + "Clerk alternatives"
  A-->>B: WorkOS, Auth0, Logto, Descope...
  B->>A: discover WorkOS (in parallel per company)
  A->>D: google_search "WorkOS" → workos.com
  A->>D: map workos.com (broad + scoped) + subdomains
  A-->>B: 751 URLs grouped into changelog, pricing, news...
  B->>A: insights WorkOS
  A->>E: new session + output schema
  E->>D: crawl /changelog · scrape /pricing · scrape /blog · search news
  E-->>A: typed insights (streamed tool calls)
  A-->>B: report + tool-call diagram
```

### The three API routes

| Route | Decodo calls | Returns | Cached |
| --- | --- | --- | --- |
| `POST /api/competitors` | 2 × `search` | Ranked competitor names with sources | 1 hour, per company |
| `POST /api/discover` | `google_search`, `search`, 2–5 × `map` | Classified pages for one competitor | 1 hour, per competitor |
| `POST /api/insights` | Whatever the agent decides (usually `crawl` + 2–3 `scrape` + `search`) | Streamed tool calls, then typed insights | 1 hour, per user and competitor |

Cached responses replay the original tool-call trace, so the diagram still shows exactly how the result was made. A **Refresh** button forces a fresh run.

---

## 🤖 The eve Analyst Agent

The analyst is a [Vercel eve](https://eve.dev/docs) agent. An eve agent is a folder:

```
agent/
├── agent.ts            # model + config (no default shell/file tools)
├── instructions.md     # how the analyst works and its rules
├── tools/
│   ├── search.ts               # Decodo search
│   ├── map.ts                  # Decodo map
│   ├── scrape.ts               # Decodo scrape (+ JS rendering)
│   ├── crawl.ts                # Decodo crawl (async)
│   ├── find_competitors.ts     # company → ranked competitors
│   ├── competitor_pages.ts     # competitor → site + pages worth tracking
│   ├── competitor_updates.ts   # competitor → latest changelog text
│   └── competitor_pricing.ts   # competitor → pricing page text
├── channels/
│   ├── eve.ts                  # HTTP chat API, Clerk user auth
│   └── mcp.ts                  # MCP server, Clerk OAuth
└── lib/
    ├── clerk-auth.ts           # Clerk token + allowlist check for both channels
    └── competitor-data.ts      # helpers for the competitor tools
```

### Tools are just typed functions

From [`agent/tools/scrape.ts`](agent/tools/scrape.ts):

```ts
export default defineTool({
  description: "Read one web page with Decodo and return its main content as cleaned Markdown. If a page comes back empty, as placeholder text, or as 'loading…', call it again with render: true.",
  inputSchema: z.object({
    url: z.string().url(),
    render: z.boolean().default(false),
  }),
  async execute({ url, render }) {
    const { scrape } = await import("@/lib/decodo");
    const { cleanMarkdown } = await import("@/lib/clean");
    const markdown = cleanMarkdown(await scrape(url, { render }), 9000);
    return { note: `${markdown.length} chars`, url, markdown };
  },
});
```

`cleanMarkdown` ([`lib/clean.ts`](lib/clean.ts)) starts at the page's first heading and drops nav menus, images and duplicate lines. The WorkOS changelog shrinks from 92k characters to 16k of pure release notes before the model sees it.

### Structured output, not "please return JSON"

The insights route sends one turn with an `outputSchema` ([`lib/insights-schema.ts`](lib/insights-schema.ts)), so eve validates the result before the turn ends:

```ts
const { session, delivery } = await client.sessions.create<Insights>({
  message: buildPrompt(name, domain, pages, previousPricing),
  outputSchema: insightsSchema,
});
for await (const event of delivery.stream()) {
  // call.requested / call.settled → streamed to the browser as diagram nodes
}
const { data } = await delivery.result(); // typed Insights
```

If the model ever returns an empty or placeholder result, the route asks the same session once more. It already has every page in its history, so the retry is cheap.

### Why the agent can't hurt you

- `defaultTools: false` — no shell, no file system, no generic web fetch. Only Decodo-backed tools.
- Source URLs must be `http(s)` (enforced in the schema and again when rendering links).
- The agent's instructions cap it at about 8 tool calls per competitor.

---

## 🔐 Auth & the MCP Server

### Clerk in three places

| Where | How it's protected |
| --- | --- |
| The page | Signed-out visitors see a landing page with **Sign in**. Signed-in users on the allowlist get the tracker; everyone else sees "This app is private". |
| `/api/*` routes | `requireUser()` ([`lib/require-user.ts`](lib/require-user.ts)) returns 401 without a Clerk session and 403 if you're not on the allowlist. These routes spend Decodo and AI credits, so this matters. |
| eve chat (`/eve/v1/*`) | The browser sends the Clerk session token as a Bearer token. [`agent/lib/clerk-auth.ts`](agent/lib/clerk-auth.ts) verifies it, and each user only sees chat sessions they created. |

### Private by default: the Clerk allowlist decides who gets in

The app runs in Clerk **waitlist** mode, so nobody can sign up on their own. On top of that, every API route, the agent chat and the MCP server check the signed-in user's verified email against the **Clerk allowlist** ([`lib/access.ts`](lib/access.ts)). Clerk is the single source of truth: add or remove someone there and access changes immediately, with no redeploy. Anyone not on the list gets a "This app is private" page, and `403` from the API and MCP. An empty allowlist lets nobody in.

```bash
# Who's allowed?
npx -y clerk@latest api /allowlist_identifiers
# Allow someone (an email, or a whole domain like "@yourcompany.com")
npx -y clerk@latest api /allowlist_identifiers -d '{"identifier":"you@example.com","notify":false}'
# Waitlist-only sign-up
npx -y clerk@latest config patch --json '{"auth_access_control":{"sign_up_mode":"waitlist"}}'
```

### Rival Radar's own MCP server

The agent's tools are published as an MCP server at `/eve/v1/mcp` ([`agent/channels/mcp.ts`](agent/channels/mcp.ts)):

```ts
export default mcpChannel({
  agent: false, // no agent_* job tools: keep the surface simple
  tools: true,  // publish the agent's tools for direct calls
  auth: oauthResource([clerkAuth("oauth_token", { challenge: false }), localDev()], {
    issuer: clerkIssuer(), // your Clerk Frontend API URL
    metadataPath: "/eve/v1/mcp-oauth-protected-resource",
  }),
});
```

**The tools your MCP client gets:**

| Tool | Input | Returns |
| --- | --- | --- |
| `find_competitors` | `company` | Ranked competitors with source links |
| `competitor_pages` | `competitor`, optional `domain` | Official site + changelog, news, pricing, docs, careers, security, status pages |
| `competitor_updates` | `competitor`, optional `domain` | Latest changelog / release notes as text, plus newest dated entries |
| `competitor_pricing` | `competitor`, optional `domain` | Pricing page as text: plans and prices |
| `search` · `map` · `scrape` · `crawl` | query / URL | The raw Decodo calls, for anything else |

The competitor tools share the app's one-hour cache, so anything you've looked up in the web app comes back instantly over MCP. The first lookup of a brand-new company maps its whole site, which can take a minute.

What an MCP client sees when it connects:

1. It calls `/eve/v1/mcp` and gets `401` with a `resource_metadata` link.
2. The metadata names Clerk as the authorization server.
3. The client registers itself with Clerk (dynamic client registration), opens Clerk's sign-in page, and gets an OAuth token for **your** account.
4. It calls again with the token. If your email is on the allowlist, it gets the tools; otherwise `403`.

**Connect from Claude Code:**

```bash
claude mcp add --transport http rival-radar https://<your-app>.vercel.app/eve/v1/mcp
```

Then run `/mcp` in Claude Code to sign in. The **Connect MCP** button in the top right of the app gives you this command (plus Cursor and VS Code snippets) with your URL filled in, and a **Test connection** button.

---

## 🏁 Run It Yourself

### Prerequisites

- Node.js **24+**
- A **Decodo** account (free plan: up to 10,000 requests a month, no credit card required) 👉 [sign up here](https://decodo.com/web-data-api?utm_medium=influencer&utm_source=Sonny+Sangha&promoter_id=16090209&fpr=sonny-ff57c7), then copy your API key from the [dashboard](https://dashboard.decodo.com/web-data/playground)
- A **Clerk** account 👉 [go.clerk.com/sonny](https://go.clerk.com/sonny)
- A **Vercel** account (for AI Gateway and deploying)

### 1. Clone and install

```bash
git clone https://github.com/sonnysangha/decodo-tutorial.git
cd decodo-tutorial
npm install
cp .env.example .env.local
```

### 2. Connect your coding agent to Decodo (optional, recommended)

If you build with Claude Code, Cursor or similar, give your agent Decodo superpowers first. It's how this project was prototyped.

**Agent Skills** teach your agent the right way to use Decodo (map before crawl, scope every crawl, which target to use). Point your agent at the skill and ask it to follow it:

```text
Set up Decodo for me. Read and follow:
https://raw.githubusercontent.com/Decodo/agent-skills/main/skills/decodo-web-scraping/SKILL.md
My API key is in DECODO_AUTH_TOKEN. Never print it or commit it.
```

**Decodo's MCP server** (`mcp.decodo.com`, run by Decodo) gives your coding agent search, map, scrape and crawl while you build. Not to be confused with **Rival Radar's own MCP server** (`/eve/v1/mcp` on your deployment), which this project builds:

```bash
claude mcp add --transport http decodo https://mcp.decodo.com/mcp \
  --header "Authorization: Bearer $DECODO_AUTH_TOKEN"
```

**Decodo CLI** for the terminal:

```bash
npm install -g @decodo/cli
decodo setup --token "$DECODO_AUTH_TOKEN"
decodo scrape https://ip.decodo.com
```

### 3. Clerk

```bash
npx -y clerk@latest auth login
npx -y clerk@latest apps create "Rival Radar"
npx -y clerk@latest link --app <app_id>
npx -y clerk@latest env pull     # writes the Clerk keys to .env.local
```

For the MCP server, turn on **dynamic client registration** so MCP clients can register themselves:

```bash
npx -y clerk@latest api /instance/oauth_application_settings -X PATCH \
  -d '{"dynamic_oauth_client_registration":true}'
```

**Make it private to you.** The app only lets in people on the Clerk allowlist, so add your own email (an empty allowlist lets nobody in). Then switch sign-up to waitlist mode so nobody else can create an account:

```bash
npx -y clerk@latest api /allowlist_identifiers -d '{"identifier":"you@example.com","notify":false}'
npx -y clerk@latest config patch --json '{"auth_access_control":{"sign_up_mode":"waitlist"}}'
```

> ⚠️ Waitlist mode blocks your own sign-up too. Create your account first (run the app and sign up), or invite yourself: `npx -y clerk@latest api /invitations -d '{"email_address":"you@example.com"}'`.

### 4. Decodo key and AI Gateway

Paste your Decodo API key into `DECODO_AUTH_TOKEN` in `.env.local`, then link a Vercel project so the agent can reach its model through AI Gateway:

```bash
vercel link                 # pick or create your Vercel project
npm run oidc:refresh        # pulls a Vercel OIDC token for AI Gateway (lasts ~12 hours)
```

| Variable | Where it comes from | Purpose |
| --- | --- | --- |
| `DECODO_AUTH_TOKEN` | Decodo dashboard | All web data: search, map, scrape, crawl |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | `clerk env pull` | Clerk in the browser, and the OAuth issuer URL |
| `CLERK_SECRET_KEY` | `clerk env pull` | Verifying sessions and OAuth tokens on the server |
| `VERCEL_OIDC_TOKEN` | `npm run oidc:refresh` | AI Gateway access for the eve agent (local only; automatic on Vercel) |
| `APP_ORIGIN` | Optional | Extra hostname the server may call back to (custom domains) |

Never commit `.env.local`; it's already in `.gitignore`.

### 5. Run it

```bash
npm run dev
```

`next dev` starts the app and the eve agent together. Open http://localhost:3000, sign in with your allowlisted email, and type a company.

### First-run checklist

- [ ] Signed in with Clerk, and you see the tracker (not "This app is private")
- [ ] Searching "Clerk" lists WorkOS, Auth0, Logto...
- [ ] Discovery shows a coverage table for each competitor
- [ ] The report fills in, with a tool-call diagram that includes **Crawl**
- [ ] Chat answers with a Markdown table
- [ ] Searching the same company again shows **cached · just now**
- [ ] **Connect MCP → Test connection** reports the server is up
- [ ] `claude mcp add ...` then `/mcp` signs in, and `find_competitors` works

---

## 🚀 Deployment

### 1. Add your environment variables to Vercel

```bash
vercel env add DECODO_AUTH_TOKEN production
vercel env add NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY production
vercel env add CLERK_SECRET_KEY production
```

AI Gateway uses the project's own OIDC identity on Vercel, so no model key is needed.

### 2. Deploy

```bash
vercel deploy --prod
```

`withEve()` in [`next.config.ts`](next.config.ts) builds the eve agent as its own Vercel service and routes `/eve/v1/*` to it. No `vercel.json` needed. Node 24 is pinned in `package.json`.

### 3. Verify

```bash
curl -i -X POST https://<your-app>.vercel.app/eve/v1/mcp    # expect 401 + resource_metadata
```

Then sign in on the site, run a report, and connect Claude Code with the command from **Connect MCP**.

> **Going to production with real users?** The Clerk app above is a development instance, which works on `*.vercel.app` URLs. For a custom domain, create a Clerk production instance (`clerk deploy`) and swap in its keys.

---

## 🐛 Troubleshooting

| Symptom | Fix |
| --- | --- |
| Decodo calls fail with 401/403 | Check `DECODO_AUTH_TOKEN`. `search`, `map` and `crawl` need an **API key**, not an older basic-auth token. |
| "This app is private" after signing in | Your email isn't on the Clerk allowlist. Add it: `npx -y clerk@latest api /allowlist_identifiers -d '{"identifier":"you@example.com","notify":false}'`. |
| Can't sign up at all | Waitlist mode is on. Invite yourself: `npx -y clerk@latest api /invitations -d '{"email_address":"you@example.com"}'`. |
| A competitor shows "found via search" | That site refuses mapping (google.com does), so its pages came from search results instead. Expected. |
| A competitor resolves to the wrong site | Re-add it with the domain filled in, e.g. `Mistral` + `mistral.ai`. |
| Agent errors about AI Gateway locally | The OIDC token expired. Run `npm run oidc:refresh` and restart `npm run dev`. |
| Chat says "Sign in" or 401 | Your Clerk session expired. Sign in again. |
| MCP client can't register | Turn on `dynamic_oauth_client_registration` in Clerk (step 3). |
| MCP returns 403 after sign-in | The account you signed in with isn't on the Clerk allowlist. |
| MCP tool times out on a new company | The first lookup maps the whole site. Call `competitor_pages` once, then the other tools are fast for an hour. |
| Report seems stale | Click **Refresh** next to the "cached" badge. Results are cached for one hour. |

---

## 🏆 Take It Further

These are extension ideas, not existing features:

- **Scheduled tracking** — Run the report daily with Vercel Schedules and email a diff of new features and pricing changes.
- **Durable history** — Move pricing snapshots from Runtime Cache to Postgres for a full pricing timeline.
- **More Decodo targets** — Track competitor reviews, app-store listings or Reddit threads with Decodo's dedicated targets.
- **Geo pricing** — Use Decodo's `geo` option to compare pricing pages across countries.
- **Slack channel** — Add an eve Slack channel so the team can ask the analyst questions in Slack.

---

## 📋 Quick Reference

| Command | What it does |
| --- | --- |
| `npm run dev` | App + eve agent locally |
| `npm run build` | Production build (Next.js builds the agent service too) |
| `npm run typecheck` | TypeScript check |
| `npm run oidc:refresh` | Refresh the local AI Gateway token |
| `npm run build:agent` | Build only the eve agent |

| File | Purpose |
| --- | --- |
| [`lib/decodo.ts`](lib/decodo.ts) | The Decodo client: search, google_search, map, scrape, crawl |
| [`lib/cached.ts`](lib/cached.ts) | One-hour cached lookups shared by the app and MCP tools |
| [`lib/access.ts`](lib/access.ts) | Private-app gate: checks the Clerk allowlist |
| [`lib/discover.ts`](lib/discover.ts) | Competitor + official site + mapping pipeline |
| [`lib/classify.ts`](lib/classify.ts) | Groups mapped URLs into categories, reads dates |
| [`app/api/insights/route.ts`](app/api/insights/route.ts) | Runs the eve analyst and streams tool calls |
| [`agent/`](agent/) | The eve agent: instructions, Decodo tools, channels |
| [`components/report.tsx`](components/report.tsx) | The combined, filterable report |
| [`components/chat-dock.tsx`](components/chat-dock.tsx) | Docked chat (AI Elements, typing dots, tool steps) |
| [`components/tool-diagram.tsx`](components/tool-diagram.tsx) | Tool-call pipeline diagram |

---

## 📜 License & Notices

This project is for educational purposes. Competitor data comes from public web pages at the time of the run and may be incomplete or out of date; always check the linked source before acting on it. Respect the terms of service of the sites you analyse.

Signup links in this README use the project owner's campaign URL for Clerk.

---

Built with ❤️ for the PAPAFAM. Now go **destroy the like button** on the video and build your own. 🚀

**[Decodo →](https://decodo.com/web-data-api?utm_medium=influencer&utm_source=Sonny+Sangha&promoter_id=16090209&fpr=sonny-ff57c7)** · **[Clerk →](https://go.clerk.com/sonny)** · **[Join the AI Community →](https://www.papareact.com/ztoh-form)**
