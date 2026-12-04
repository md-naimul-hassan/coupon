"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { SORT_OPTIONS, listingHref } from "@/src/lib/search/params";
import type { SearchParamsState, SortKey } from "@/src/lib/search/types";

/**
 * Sort control. With JavaScript it navigates on change; without it, the
 * surrounding GET form and its Apply button do the same job.
 */
export function SortSelect({ base, state }: { base: string; state: SearchParamsState }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const options = state.q ? SORT_OPTIONS : SORT_OPTIONS.filter((o) => o.value !== "relevance");

  return (
    <form action={base} method="get" className="flex items-center gap-2">
      {state.q && <input type="hidden" name="q" value={state.q} />}
      {state.category && base === "/search" && <input type="hidden" name="category" value={state.category} />}
      {state.provider && <input type="hidden" name="provider" value={state.provider} />}
      {state.type !== "all" && <input type="hidden" name="type" value={state.type} />}
      {state.min > 0 && <input type="hidden" name="min" value={state.min} />}
      {state.verified && <input type="hidden" name="verified" value="1" />}
      <label htmlFor="sort" className="text-sm text-ink-soft">
        Sort by
      </label>
      <select
        id="sort"
        name="sort"
        defaultValue={state.sort}
        aria-busy={pending}
        onChange={(e) => {
          const sort = e.target.value as SortKey;
          startTransition(() => router.push(listingHref(base, state, { sort }), { scroll: false }));
        }}
        className={`h-10 rounded-lg border border-line bg-surface pr-8 pl-3 text-sm font-medium text-ink focus:border-primary ${pending ? "opacity-60" : ""}`}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <noscript>
        <button type="submit" className="h-10 rounded-lg border border-line px-3 text-sm font-medium">
          Apply
        </button>
      </noscript>
    </form>
  );
}
