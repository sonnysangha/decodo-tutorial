"use client";

import { Streamdown, type Components } from "streamdown";

/** Only http(s) and mailto links are rendered; agent replies can echo text from untrusted pages. */
function safeHref(href?: string) {
  if (!href) return undefined;
  try {
    const url = new URL(href);
    return ["http:", "https:", "mailto:"].includes(url.protocol) ? url.href : undefined;
  } catch {
    return undefined;
  }
}

const components: Components = {
  a: ({ href, children }) => {
    const safe = safeHref(href);
    return safe ? (
      <a href={safe} target="_blank" rel="noreferrer" className="break-words font-medium text-violet-700 underline underline-offset-2 dark:text-violet-300">
        {children}
      </a>
    ) : (
      <span>{children}</span>
    );
  },
  img: () => null, // never load images the model echoes from web pages
};

/** Streaming-safe Markdown (tables, lists, code) for agent replies, via Streamdown. */
export function Markdown({ text, streaming = false }: { text: string; streaming?: boolean }) {
  return (
    <Streamdown
      className="text-sm leading-relaxed [&_table]:text-[13px]"
      components={components}
      skipHtml
      isAnimating={streaming}
      controls={{ table: true, code: true }}
    >
      {text}
    </Streamdown>
  );
}
