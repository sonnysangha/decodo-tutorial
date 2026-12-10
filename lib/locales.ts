// ISO 639-1 language codes (plus a few country codes sites use instead, like /jp/ or /br/) seen
// as locale prefixes in URLs: /fr/, /pt-BR/, /zh-hans/.
export const LANGUAGE_CODES = (
  "af am ar az bg bn bs ca cs cy da de el en eo es et eu fa fi fil fr ga gl gu ha he hi hr hu hy id ig ja jv ka kk km kn ko ku ky " +
  "lb lo lt lv mg mi mk ml mn mr ms mt ne nl nb nn pa pl ps pt ro ru rw sd si sk sl sn sq sr st su sv sw ta te tg th tk tl tr ug uk ur uz vi xh yo zh zu " +
  "jp kr cn tw br mx"
).split(" ");

// Codes that are also everyday path words. Only treated as a locale when they start the path.
const AMBIGUOUS = ["as", "be", "is", "it", "my", "no", "or", "so", "to"];

const NON_ENGLISH = [...LANGUAGE_CODES, ...AMBIGUOUS].filter((c) => c !== "en");

/** True for /fr, /pt-BR, /zh-hans and similar locale segments. `index` is the segment's position in the path. */
export function isLocaleSegment(segment: string, index = 0): boolean {
  const match = segment.toLowerCase().match(/^([a-z]{2,3})(?:[-_][a-z]{2,4})?$/);
  if (!match) return false;
  return LANGUAGE_CODES.includes(match[1]) || (index === 0 && AMBIGUOUS.includes(match[1]));
}

/** Regex (for Decodo's exclude_paths) that drops non-English locale copies of pages. */
export const NON_ENGLISH_LOCALE_PATHS = `^/(${NON_ENGLISH.join("|")})([-_][A-Za-z]{2,4})?(/|$)`;
