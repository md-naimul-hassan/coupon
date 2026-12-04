"use client";

import Link, { useLinkStatus } from "next/link";

/**
 * A filter option rendered as a link so filters work without JavaScript and every
 * state has a shareable URL (HostAdvice keeps sort in `?sort=` the same way).
 */
export function FilterLink({
  href,
  selected,
  label,
  count,
}: {
  href: string;
  selected: boolean;
  label: string;
  count?: number;
}) {
  const disabled = !selected && count === 0;
  if (disabled) {
    return (
      <span className="flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-ink-soft/60" aria-disabled="true">
        <Dot selected={false} />
        <span className="flex-1">{label}</span>
        <span className="text-sm tabular-nums">0</span>
      </span>
    );
  }
  return (
    <Link
      href={href}
      scroll={false}
      aria-current={selected ? "true" : undefined}
      className={`group/opt flex items-center gap-2.5 rounded-lg px-2 py-1.5 hover:bg-primary-wash ${selected ? "font-semibold text-ink" : "text-ink"}`}
    >
      <Dot selected={selected} />
      <span className="flex-1">{label}</span>
      <Pending />
      {count !== undefined && <span className="text-sm text-ink-soft tabular-nums">{count}</span>}
    </Link>
  );
}

function Dot({ selected }: { selected: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`grid size-4 shrink-0 place-items-center rounded-full border-2 ${selected ? "border-primary" : "border-line group-hover/opt:border-primary"}`}
    >
      {selected && <span className="size-2 rounded-full bg-primary" />}
    </span>
  );
}

/** Fixed-size hint so showing it causes no layout shift. */
function Pending() {
  const { pending } = useLinkStatus();
  return (
    <span
      aria-hidden="true"
      className={`size-1.5 rounded-full bg-primary transition-opacity ${pending ? "opacity-100" : "opacity-0"}`}
    />
  );
}
