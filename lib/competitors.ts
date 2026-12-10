import type { SearchResult } from "./types";

export type CompetitorCandidate = {
  name: string;
  /** Number of distinct search results that mention this name. */
  mentions: number;
  sources: { title: string; link: string }[];
};

// Words that start list items in "best X alternatives" articles but are not companies.
const STOPWORDS = new Set(
  `a an and are as at be best better but by can check choose compare comparison comparisons competitor competitors
  alternatives alternative consider each every features for free from get great has have here honorable how i if in
  into is it its it's just like list main many may mentions more most my new no not now of on one or other our over
  overview plus pricing pros cons rated read review reviews see similar so some such than that the their them then
  there these they this those to top tools try use using vs versus was we what when where which while who why will
  with without you your yes jan feb mar apr may jun jul aug sep sept oct nov dec january february march april june
  july august september october november december today ai app apps software platform platforms tool company companies
  market share category insights guide updated ultimate complete key leading major other others rivals rival options
  option design designs ux ui notes docs note editor editors auth authentication api apis sso saas oauth identity login logins ceding owning lightweight source available simple modern`.split(/\s+/),
);

const DELIMITERS = /\s*(?:,|·|\||;|\bvs\.?\b|\bversus\b|\band\b|\bor\b|\(|\)|\b\d{1,2}\.\s|:|—|–|\s-\s|!|\?)\s*/i;

function normalize(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "");
}

/** Pulls a leading proper-noun phrase (1–3 capitalised words) out of a list segment. */
function leadingName(segment: string): string | null {
  const words = segment.trim().replace(/\.+$/, "").split(/\s+/);
  const picked: string[] = [];
  for (const word of words) {
    const clean = word.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}.+]+$/gu, "");
    if (!clean || /['’]/.test(clean)) break;
    const looksProper = /^[\p{Lu}\p{N}]/u.test(clean) || /^[a-z]+\.(ai|io|com|so|dev|app|co)$/.test(clean);
    if (!looksProper) break;
    picked.push(clean.replace(/\.$/, ""));
    if (picked.length === 3) break;
  }
  if (picked.length === 0) return null;
  // Drop trailing stopwords ("Notion Alternatives" -> "Notion").
  while (picked.length && STOPWORDS.has(picked[picked.length - 1].toLowerCase())) picked.pop();
  // Drop leading stopwords ("Top Anthropic" -> "Anthropic").
  while (picked.length && STOPWORDS.has(picked[0].toLowerCase())) picked.shift();
  if (picked.length === 0) return null;
  const name = picked.join(" ");
  if (name.length < 2 || name.length > 32) return null;
  if (/^\d+$/.test(name)) return null;
  return name;
}

/**
 * Turns "X competitors" / "X alternatives" search results into a ranked list of competitor names.
 * Names are counted once per result; names seen in more results rank higher.
 */
export function extractCompetitors(company: string, results: SearchResult[], max = 12): CompetitorCandidate[] {
  const self = normalize(company);
  const byKey = new Map<string, CompetitorCandidate & { display: Map<string, number> }>();

  for (const result of results) {
    const text = `${result.title}. ${result.description}`.replace(/Read more$/i, "");
    const seenInThisResult = new Set<string>();

    for (const segment of text.split(DELIMITERS)) {
      if (!segment) continue;
      const name = leadingName(segment);
      if (!name) continue;
      const key = normalize(name);
      if (!key || key === self || (self.length >= 4 && key.includes(self)) || seenInThisResult.has(key)) continue;
      seenInThisResult.add(key);

      const entry = byKey.get(key) ?? {
        name,
        mentions: 0,
        sources: [] as CompetitorCandidate["sources"],
        display: new Map<string, number>(),
      };
      entry.mentions += 1;
      entry.display.set(name, (entry.display.get(name) ?? 0) + 1);
      if (entry.sources.length < 3) entry.sources.push({ title: result.title, link: result.link });
      byKey.set(key, entry);
    }
  }

  const all = [...byKey.values()].map(({ display, ...rest }) => ({
    ...rest,
    // Use the most common spelling.
    name: [...display.entries()].sort((a, b) => b[1] - a[1])[0][0],
  }));

  // A name mentioned by two or more results is a much stronger signal than a one-off.
  const strong = all.filter((c) => c.mentions >= 2);
  const pool = strong.length >= 4 ? strong : all;
  return pool.sort((a, b) => b.mentions - a.mentions || a.name.localeCompare(b.name)).slice(0, max);
}
