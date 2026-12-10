"use client";

import { useEffect, useRef, useState } from "react";

const SERVER_NAME = "competitor-analyst";
const MCP_PATH = "/eve/v1/mcp";

type Client = "claude" | "cursor" | "vscode";

const CLIENTS: { id: Client; label: string; file?: string }[] = [
  { id: "claude", label: "Claude Code" },
  { id: "cursor", label: "Cursor", file: "~/.cursor/mcp.json" },
  { id: "vscode", label: "VS Code", file: ".vscode/mcp.json" },
];

function snippet(client: Client, url: string) {
  switch (client) {
    case "claude":
      return `claude mcp add --transport http ${SERVER_NAME} ${url}`;
    case "cursor":
      return JSON.stringify({ mcpServers: { [SERVER_NAME]: { url } } }, null, 2);
    case "vscode":
      return JSON.stringify({ servers: { [SERVER_NAME]: { type: "http", url } } }, null, 2);
  }
}

type Test =
  | { state: "idle" }
  | { state: "testing" }
  | { state: "ok"; tools: string[] }
  | { state: "oauth"; metadata: string }
  | { state: "error"; message: string };

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
      className="shrink-0 rounded-md border border-zinc-200 px-2 py-1 text-xs font-medium hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-800"
    >
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

export function McpConnect() {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState("");
  const [client, setClient] = useState<Client>("claude");
  const [test, setTest] = useState<Test>({ state: "idle" });
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onClick = (e: MouseEvent) => {
      if (panel.current && !panel.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [open]);

  function toggle() {
    setUrl(`${window.location.origin}${MCP_PATH}`);
    setOpen((o) => !o);
  }

  async function runTest() {
    setTest({ state: "testing" });
    try {
      const res = await fetch("/api/mcp-check", { method: "POST" });
      const body = (await res.json()) as { ok: boolean; oauth?: boolean; metadata?: string; tools?: string[]; error?: string };
      if (body.ok && body.oauth && body.metadata) setTest({ state: "oauth", metadata: body.metadata });
      else if (body.ok) setTest({ state: "ok", tools: body.tools ?? [] });
      else setTest({ state: "error", message: body.error ?? "Connection failed" });
    } catch (err) {
      setTest({ state: "error", message: err instanceof Error ? err.message : "Connection failed" });
    }
  }

  const code = url ? snippet(client, url) : "";
  const file = CLIENTS.find((c) => c.id === client)?.file;

  return (
    <div ref={panel} className="relative">
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-haspopup="dialog"
        className="inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-white/90 px-3.5 py-2 text-sm font-medium shadow-sm backdrop-blur hover:border-violet-400 dark:border-zinc-700 dark:bg-zinc-900/90"
      >
        <svg viewBox="0 0 24 24" className="size-4 text-violet-600" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
          <path d="M9 7V3M15 7V3M6 7h12v4a6 6 0 0 1-12 0zM12 17v4" />
        </svg>
        Connect MCP
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Connect to the MCP server"
          className="absolute right-0 mt-2 max-h-[calc(100dvh-5rem)] w-[min(28rem,calc(100vw-2rem))] overflow-y-auto overscroll-contain rounded-2xl border border-zinc-200 bg-white p-4 shadow-2xl dark:border-zinc-800 dark:bg-zinc-950"
        >
          <h2 className="font-semibold">Use the analyst from your own tools</h2>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            This app runs an MCP server. Clients can run the competitor analyst (<code className="text-xs">agent_start</code>,{" "}
            <code className="text-xs">agent_get</code>) or call the Decodo tools directly.
          </p>

          <label className="mt-4 block text-xs font-medium uppercase tracking-wide text-zinc-500">Server URL</label>
          <div className="mt-1 flex items-center gap-2 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 dark:border-zinc-800 dark:bg-zinc-900">
            <code className="min-w-0 flex-1 truncate text-[13px]">{url}</code>
            <CopyButton text={url} />
          </div>

          <div className="mt-4 flex gap-1 rounded-lg bg-zinc-100 p-1 dark:bg-zinc-900" role="tablist" aria-label="MCP client">
            {CLIENTS.map((c) => (
              <button
                key={c.id}
                type="button"
                role="tab"
                aria-selected={client === c.id}
                onClick={() => setClient(c.id)}
                className={`flex-1 rounded-md px-2 py-1 text-xs font-medium ${
                  client === c.id ? "bg-white shadow-sm dark:bg-zinc-800" : "text-zinc-600 dark:text-zinc-400"
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
          {file && <p className="mt-2 text-xs text-zinc-500">Add to {file}</p>}
          <div className="relative mt-2">
            <pre className="whitespace-pre-wrap break-all rounded-lg bg-zinc-900 p-3 pr-16 text-xs text-zinc-100">{code}</pre>
            <div className="absolute right-2 top-2">
              <CopyButton text={code} />
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={runTest}
              disabled={test.state === "testing"}
              className="rounded-lg bg-violet-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-violet-700 disabled:opacity-50"
            >
              {test.state === "testing" ? "Testing…" : "Test connection"}
            </button>
            {test.state === "ok" && (
              <span className="text-xs text-emerald-700 dark:text-emerald-400">Connected · {test.tools.length} tools: {test.tools.join(", ")}</span>
            )}
            {test.state === "oauth" && (
              <span className="text-xs text-emerald-700 dark:text-emerald-400">
                Server is up and asks for Clerk sign-in (OAuth). Your MCP client opens the sign-in page on first connect.
              </span>
            )}
            {test.state === "error" && <span className="text-xs text-red-600">{test.message}</span>}
          </div>

          <p className="mt-4 rounded-lg bg-violet-50 px-3 py-2 text-xs text-violet-950 dark:bg-violet-950/50 dark:text-violet-200">
            Secured with Clerk OAuth. On first connect your client opens a Clerk sign-in page, registers itself, and gets a
            token for your account. In Claude Code, run <code>/mcp</code> after adding the server to sign in.
          </p>
        </div>
      )}
    </div>
  );
}
