import Link from "next/link";
import { listingHref } from "@/src/lib/search/params";
import type { SearchParamsState } from "@/src/lib/search/types";

/** Numbered pagination with ellipses: 1 … 4 5 6 … 12 */
export function Pagination({
  base,
  state,
  page,
  totalPages,
}: {
  base: string;
  state: SearchParamsState;
  page: number;
  totalPages: number;
}) {
  if (totalPages <= 1) return null;
  const pages = new Set([1, totalPages, page - 1, page, page + 1].filter((p) => p >= 1 && p <= totalPages));
  const list = [...pages].sort((a, b) => a - b);
  const items: Array<number | "gap"> = [];
  list.forEach((p, i) => {
    if (i > 0 && p - list[i - 1] > 1) items.push("gap");
    items.push(p);
  });
  const cls = "grid h-10 min-w-10 place-items-center rounded-lg px-3 text-sm font-semibold";
  return (
    <nav aria-label="Pagination" className="mt-8 flex flex-wrap items-center justify-center gap-1.5">
      {page > 1 ? (
        <Link href={listingHref(base, state, { page: page - 1 })} className={`${cls} text-primary hover:bg-primary-wash`} rel="prev">
          Previous
        </Link>
      ) : (
        <span className={`${cls} text-ink-soft/50`} aria-disabled="true">
          Previous
        </span>
      )}
      {items.map((it, i) =>
        it === "gap" ? (
          <span key={`gap-${i}`} className="px-1 text-ink-soft" aria-hidden="true">
            …
          </span>
        ) : (
          <Link
            key={it}
            href={listingHref(base, state, { page: it })}
            aria-current={it === page ? "page" : undefined}
            aria-label={`Page ${it}`}
            className={`${cls} ${it === page ? "bg-ink text-paper" : "text-ink hover:bg-primary-wash"}`}
          >
            {it}
          </Link>
        ),
      )}
      {page < totalPages ? (
        <Link href={listingHref(base, state, { page: page + 1 })} className={`${cls} text-primary hover:bg-primary-wash`} rel="next">
          Next
        </Link>
      ) : (
        <span className={`${cls} text-ink-soft/50`} aria-disabled="true">
          Next
        </span>
      )}
    </nav>
  );
}
