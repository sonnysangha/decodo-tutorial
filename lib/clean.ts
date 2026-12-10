/**
 * Shrinks scraped Markdown before it goes to the model: drops images, turns links into their
 * text, removes nav-style link lists and collapses whitespace.
 */
export function cleanMarkdown(markdown: string, maxChars = 8000): string {
  // Most pages open with navigation; the real content usually starts at the first H1.
  const h1 = markdown.search(/^# \S/m);
  const body = h1 > 0 && h1 < markdown.length * 0.8 ? markdown.slice(h1) : markdown;

  let text = body
    .replace(/!\[[^\]]*]\([^)]*\)/g, "") // images
    .replace(/\[([^\]]*)]\((?:[^()]|\([^)]*\))*\)/g, "$1") // links -> text
    .replace(/<[^>]+>/g, "") // stray HTML
    .replace(/[ \t]+/g, " ");

  // Drop runs of very short lines (menus, footers) but keep headings and sentences.
  const lines = text.split("\n").map((l) => l.trim());
  const kept: string[] = [];
  for (const line of lines) {
    if (!line) {
      if (kept.at(-1) !== "") kept.push("");
      continue;
    }
    if (line === kept.findLast((k) => k !== "")) continue; // repeated line, e.g. a doubled date
    const isHeading = /^#{1,6}\s/.test(line);
    const words = line.split(/\s+/).length;
    if (isHeading || words >= 4 || /\d/.test(line) || /[$€£]/.test(line)) kept.push(line);
  }
  text = kept.join("\n").replace(/\n{3,}/g, "\n\n").trim();

  return text.length > maxChars ? `${text.slice(0, maxChars)}\n…[truncated]` : text;
}
