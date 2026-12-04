import type { HighlightRanges } from "./types";

/** Lowercase, strip accents, turn "&" into "and", collapse everything else to single spaces. */
export function normalize(input: string): string {
  return input
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function tokenize(input: string): string[] {
  const n = normalize(input);
  return n ? n.split(" ") : [];
}

/** Bounded Levenshtein distance; returns max + 1 as soon as it is exceeded. */
export function editDistance(a: string, b: string, max = 2): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      rowMin = Math.min(rowMin, cur[j]);
    }
    if (rowMin > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}

/** Allowed typos for a query token: none under 4 chars, 1 under 7, otherwise 2. */
export function typoBudget(token: string): number {
  if (token.length < 4) return 0;
  return token.length < 7 ? 1 : 2;
}

/**
 * Score how well one query token matches a normalized field.
 * 0 = no match. Higher is better.
 */
export function scoreToken(token: string, field: string): number {
  if (!field) return 0;
  if (field === token) return 100;
  if (field.startsWith(token)) return 80;
  const compact = field.replace(/ /g, "");
  if (compact.startsWith(token)) return 70;
  const words = field.split(" ");
  if (words.some((w) => w.startsWith(token))) return 60;
  // Mid-word matches are noise for very short input ("ni" in "Botanics").
  if (token.length >= 3 && field.includes(token)) return 35;
  const budget = typoBudget(token);
  if (budget > 0) {
    for (const w of words) {
      const prefix = w.slice(0, token.length + 1);
      if (
        editDistance(token, w.slice(0, token.length), budget) <= budget ||
        editDistance(token, prefix, budget) <= budget
      ) {
        return 20;
      }
    }
  }
  return 0;
}

/**
 * Character ranges in `display` that match the query tokens,
 * preferring word-start matches, for <mark> highlighting.
 */
export function highlightRanges(display: string, query: string): HighlightRanges {
  const tokens = tokenize(query);
  if (!tokens.length) return [];
  // Map each character of a lowercased, accent-stripped copy back to the original index.
  const folded = display.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase();
  if (folded.length !== display.length) return [];
  const ranges: HighlightRanges = [];
  for (const token of tokens) {
    let at = -1;
    const re = new RegExp(`(^|[^a-z0-9])(${escapeRegExp(token)})`, "g");
    const m = re.exec(folded);
    if (m) at = m.index + m[1].length;
    else at = folded.indexOf(token);
    if (at >= 0) ranges.push([at, at + token.length]);
  }
  return mergeRanges(ranges);
}

function mergeRanges(ranges: HighlightRanges): HighlightRanges {
  const sorted = [...ranges].sort((a, b) => a[0] - b[0]);
  const out: HighlightRanges = [];
  for (const r of sorted) {
    const last = out[out.length - 1];
    if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1]);
    else out.push([r[0], r[1]]);
  }
  return out;
}

function escapeRegExp(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
