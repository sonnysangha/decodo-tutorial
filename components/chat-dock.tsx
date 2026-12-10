"use client";

import { useAuth } from "@clerk/nextjs";
import { useEveAgent } from "eve/react";
import type { EveMessage, EveMessagePart } from "eve/react";
import { ArrowUpIcon, ChevronDownIcon, SparklesIcon, SquareIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { Bubble, BubbleContent } from "@/components/ui/bubble";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupText,
  InputGroupTextarea,
} from "@/components/ui/input-group";
import { Message, MessageContent } from "@/components/ui/message";
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@/components/ui/message-scroller";
import { Trace, TraceIcon, TraceLine, TraceTitle } from "@/components/ui/trace";
import type { ToolName } from "@/lib/trace";
import { Markdown } from "./markdown";
import { ToolIcon } from "./tool-diagram";

export type DockCompany = { name: string; color: string };
export const ALL = "__all__";

const DECODO_TOOLS = new Set(["search", "map", "scrape", "crawl"]);
const TOOL_VERB: Record<string, [string, string]> = {
  scrape: ["Reading", "Read"],
  crawl: ["Crawling", "Crawled"],
  map: ["Mapping", "Mapped"],
  search: ["Searching", "Searched"],
};

const SUGGESTIONS = {
  all: [
    "Who shipped the most in the last month?",
    "Compare their pricing for a 50k MAU B2B app",
    "Who is moving fastest on AI agents?",
  ],
  one: [
    "What did they ship in the last month?",
    "Which of these features matter most for us, and why?",
    "Dig into their pricing page: any hidden limits or add-ons?",
  ],
};

type ToolPart = Extract<EveMessagePart, { type: "tool" }>;

/** Three bouncing dots, shown while the analyst is thinking and before any text arrives. */
function TypingIndicator() {
  return (
    <Message>
      <MessageContent>
        <Bubble variant="muted">
          <BubbleContent>
            <span className="flex h-5 items-center gap-1" role="status" aria-label="Analyst is typing">
              {[0, 150, 300].map((delay) => (
                <span
                  key={delay}
                  className="size-2 animate-bounce rounded-full bg-violet-500/70"
                  style={{ animationDelay: `${delay}ms`, animationDuration: "900ms" }}
                />
              ))}
            </span>
          </BubbleContent>
        </Bubble>
      </MessageContent>
    </Message>
  );
}

/** One Decodo tool call as a trace line: "Reading workos.com/pricing", with a shimmer while it runs. */
function ToolStep({ part }: { part: ToolPart }) {
  const input = (part.input ?? {}) as { url?: string; query?: string };
  const target = (input.url ?? input.query ?? "").replace(/^https?:\/\/(www\.)?/, "");
  const tool = (DECODO_TOOLS.has(part.name) ? part.name : "ai") as ToolName;
  const running = part.state === "streaming" || (part.output === undefined && part.error === undefined);
  const [doing, done] = TOOL_VERB[part.name] ?? ["Running", "Ran"];
  return (
    <TraceLine status={part.error ? "error" : running ? "running" : undefined}>
      <TraceIcon>
        <ToolIcon tool={tool} className="size-3.5" />
      </TraceIcon>
      <TraceTitle className="min-w-0 truncate">
        {part.error ? `Failed: ${part.name}` : running ? doing : done}{" "}
        <span className="font-mono text-[12px]">{target}</span>
      </TraceTitle>
    </TraceLine>
  );
}

function AgentMessage({ message, streaming }: { message: EveMessage; streaming: boolean }) {
  const tools = message.parts.filter((p): p is ToolPart => p.type === "tool" && !p.hidden);
  const text = message.parts
    .filter((p): p is Extract<EveMessagePart, { type: "text" }> => p.type === "text")
    .map((p) => p.text)
    .join("\n\n");
  return (
    <Message>
      <MessageContent className="gap-2">
        {tools.length > 0 && (
          <Trace>
            {tools.map((part) => (
              <ToolStep key={part.callId} part={part} />
            ))}
          </Trace>
        )}
        {text && <Markdown text={text} streaming={streaming} />}
      </MessageContent>
    </Message>
  );
}

function UserMessage({ message }: { message: EveMessage }) {
  const text = message.parts.map((p) => (p.type === "text" ? p.text : "")).join("");
  return (
    <Message align="end">
      <MessageContent>
        <Bubble align="end" variant="muted">
          <BubbleContent className="whitespace-pre-wrap">{text}</BubbleContent>
        </Bubble>
      </MessageContent>
    </Message>
  );
}

function Thread({
  sessionId,
  onSession,
  clientContext,
  placeholder,
  suggestions,
  expanded,
  onExpand,
}: {
  sessionId?: string;
  onSession?: (id: string) => void;
  clientContext?: () => string;
  placeholder: string;
  suggestions: string[];
  expanded: boolean;
  onExpand: () => void;
}) {
  const { getToken } = useAuth();
  // The Clerk session token authenticates the user to the eve agent; it is fetched fresh per request.
  const auth = { bearer: async () => (await getToken()) ?? "" };
  const agent = useEveAgent(sessionId ? { initialSession: { sessionId, streamIndex: 0 }, resume: true, auth } : { auth });
  const [draft, setDraft] = useState("");
  const messages = agent.messages;
  const busy = agent.status !== "idle";
  const createdId = agent.session?.sessionId;
  const last = messages.at(-1);
  const lastHasText = last?.role === "assistant" && last.parts.some((p) => p.type === "text" && p.text.trim());
  // Dots while waiting for the first words of a reply (tool steps can show above them).
  const showTyping = agent.status === "busy" && !lastHasText;

  useEffect(() => {
    if (createdId && createdId !== sessionId) onSession?.(createdId);
  }, [createdId, sessionId, onSession]);

  function submit(text: string) {
    const message = text.trim();
    if (!message || busy) return;
    setDraft("");
    onExpand();
    void agent.send(message, clientContext ? { clientContext: clientContext() } : undefined);
  }

  return (
    <>
      {expanded && (
        <div className="border-t border-zinc-100 dark:border-zinc-800">
          {messages.length === 0 && !busy ? (
            <div className="flex flex-col items-start gap-3 px-4 py-4">
              <p className="flex items-center gap-1.5 text-xs text-zinc-500">
                <SparklesIcon className="size-3.5 text-violet-500" /> Try asking
              </p>
              <div className="flex flex-wrap gap-2">
                {suggestions.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => submit(s)}
                    className="rounded-full border border-zinc-200 bg-white px-3 py-1.5 text-xs text-zinc-700 transition hover:border-violet-400 hover:text-violet-800 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="h-[45vh]">
              <MessageScrollerProvider autoScroll>
                <MessageScroller>
                  <MessageScrollerViewport>
                    <MessageScrollerContent className="gap-5 px-4 py-4">
                      {messages.map((m, i) => (
                        <MessageScrollerItem key={m.id} messageId={m.id} scrollAnchor={m.role === "user"}>
                          {m.role === "user" ? (
                            <UserMessage message={m} />
                          ) : (
                            <AgentMessage message={m} streaming={busy && i === messages.length - 1} />
                          )}
                        </MessageScrollerItem>
                      ))}
                      {showTyping && (
                        <MessageScrollerItem messageId="typing">
                          <TypingIndicator />
                        </MessageScrollerItem>
                      )}
                      {agent.error && <p className="text-xs text-red-600">{agent.error.message}</p>}
                    </MessageScrollerContent>
                  </MessageScrollerViewport>
                  <MessageScrollerButton />
                </MessageScroller>
              </MessageScrollerProvider>
            </div>
          )}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit(draft);
        }}
        className="border-t border-zinc-100 p-3 dark:border-zinc-800"
      >
        <InputGroup className="rounded-xl bg-white dark:bg-zinc-900">
          <InputGroupTextarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onFocus={onExpand}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                submit(draft);
              }
            }}
            disabled={agent.status === "resuming"}
            placeholder={agent.status === "resuming" ? "Loading conversation…" : placeholder}
            aria-label={placeholder}
            rows={1}
            className="max-h-32 min-h-10 text-sm"
          />
          <InputGroupAddon align="block-end" className="justify-between">
            <InputGroupText className="text-[11px] text-zinc-500">
              {busy ? "Analyst is working…" : "Enter to send · Shift+Enter for a new line"}
            </InputGroupText>
            {busy ? (
              <InputGroupButton
                type="button"
                size="icon-sm"
                variant="outline"
                aria-label="Stop"
                onClick={() => void agent.cancel()}
              >
                <SquareIcon className="size-3 fill-current" />
              </InputGroupButton>
            ) : (
              <InputGroupButton
                type="submit"
                size="icon-sm"
                variant="default"
                aria-label="Send"
                disabled={!draft.trim()}
                className="bg-violet-600 text-white hover:bg-violet-700"
              >
                <ArrowUpIcon />
              </InputGroupButton>
            )}
          </InputGroupAddon>
        </InputGroup>
      </form>
    </>
  );
}

/**
 * Chat pinned to the bottom of the screen. Each scope (all companies, or one company) is its own eve
 * session owned by the signed-in user. Every message carries the matching insights as client
 * context, and the analyst can still scrape, crawl, map and search for anything the insights miss.
 */
export function ChatDock({
  companies,
  scope,
  onScope,
  contextFor,
  sessions,
  onSession,
}: {
  companies: DockCompany[];
  scope: string | null;
  onScope: (scope: string | null) => void;
  contextFor: (key: string) => string;
  sessions: Record<string, string>;
  onSession: (key: string, id: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const company = scope ? companies.find((c) => c.name === scope) : undefined;
  const key = company ? company.name : ALL;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3 pb-3 sm:px-6 sm:pb-4">
      <div className="pointer-events-auto mx-auto max-w-4xl overflow-hidden rounded-2xl border border-zinc-200 bg-white/95 shadow-2xl shadow-zinc-900/10 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/95">
        <div className="flex items-center gap-2 px-3 pt-3 pb-2">
          <div className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto" role="tablist" aria-label="Chat scope">
            <ScopeChip active={!company} onClick={() => onScope(null)} label={`All companies (${companies.length})`} />
            {companies.map((c) => (
              <ScopeChip key={c.name} active={company?.name === c.name} onClick={() => onScope(c.name)} label={c.name} dot={c.color} />
            ))}
          </div>
          <button
            type="button"
            onClick={() => setExpanded((e) => !e)}
            aria-expanded={expanded}
            aria-label={expanded ? "Minimize chat" : "Expand chat"}
            className="grid size-8 shrink-0 place-items-center rounded-lg text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            <ChevronDownIcon className={`size-4 transition ${expanded ? "" : "rotate-180"}`} />
          </button>
        </div>

        <Thread
          key={sessions[key] ?? `new-${key}`}
          sessionId={sessions[key]}
          onSession={(id) => onSession(key, id)}
          clientContext={() => contextFor(key)}
          placeholder={company ? `Ask about ${company.name}…` : `Ask across all ${companies.length} companies…`}
          suggestions={company ? SUGGESTIONS.one : SUGGESTIONS.all}
          expanded={expanded}
          onExpand={() => setExpanded(true)}
        />
      </div>
    </div>
  );
}

function ScopeChip({ active, onClick, label, dot }: { active: boolean; onClick: () => void; label: string; dot?: string }) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs transition ${
        active
          ? "border-violet-600 bg-violet-600 text-white"
          : "border-zinc-200 text-zinc-600 hover:border-zinc-400 dark:border-zinc-700 dark:text-zinc-300"
      }`}
    >
      {dot && <span className={`size-2 rounded-full ${dot}`} />}
      {label}
    </button>
  );
}
