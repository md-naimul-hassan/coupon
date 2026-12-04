import type { HighlightRanges } from "@/src/lib/search/types";

/** Renders text with matched ranges wrapped in <mark>. */
export function Highlight({ text, ranges }: { text: string; ranges: HighlightRanges }) {
  if (!ranges.length) return <>{text}</>;
  const parts: React.ReactNode[] = [];
  let cursor = 0;
  ranges.forEach(([start, end], i) => {
    if (start > cursor) parts.push(text.slice(cursor, start));
    parts.push(<mark key={i}>{text.slice(start, end)}</mark>);
    cursor = end;
  });
  if (cursor < text.length) parts.push(text.slice(cursor));
  return <>{parts}</>;
}
