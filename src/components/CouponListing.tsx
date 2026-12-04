import Link from "next/link";
import { CouponTicket } from "@/src/components/CouponTicket";
import { ProviderMark } from "@/src/components/ProviderMark";
import { Highlight } from "@/src/components/search/Highlight";
import { CloseDrawerButton } from "@/src/components/search/results/CloseDrawerButton";
import { FilterPanel } from "@/src/components/search/results/FilterPanel";
import { Pagination } from "@/src/components/search/results/Pagination";
import { SortSelect } from "@/src/components/search/results/SortSelect";
import { plural } from "@/src/lib/format";
import { MIN_OPTIONS, TYPE_OPTIONS, activeFilterCount, listingHref } from "@/src/lib/search/params";
import { highlightRanges } from "@/src/lib/search/text";
import type { SearchResponse } from "@/src/lib/search/types";

/**
 * Filters, sort, coupon tickets and pagination for a result set.
 * Used by /search and by category pages (`base` = "/coupons/<slug>"); every state lives in the URL.
 */
export function CouponListing({ base, result, empty }: { base: string; result: SearchResponse; empty: React.ReactNode }) {
  const state = result.params;
  const filters = activeFilterCount(state, base);
  const href = (patch: Parameters<typeof listingHref>[2]) => listingHref(base, state, patch);
  const clearHref = href({ type: "all", provider: "", min: 0, verified: false, ...(base === "/search" ? { category: "" } : {}) });

  const chips: Array<{ label: string; href: string }> = [];
  const categoryName = result.facets.category.find((c) => c.value === state.category)?.label;
  const providerName = result.facets.provider.find((p) => p.value === state.provider)?.label;
  if (base === "/search" && state.category && categoryName) chips.push({ label: categoryName, href: href({ category: "" }) });
  if (state.provider && providerName) chips.push({ label: providerName, href: href({ provider: "" }) });
  if (state.type !== "all") chips.push({ label: TYPE_OPTIONS.find((o) => o.value === state.type)!.label, href: href({ type: "all" }) });
  if (state.min) chips.push({ label: MIN_OPTIONS.find((o) => o.value === state.min)!.label, href: href({ min: 0 }) });
  if (state.verified) chips.push({ label: "Verified only", href: href({ verified: false }) });

  return (
    <>
      {result.providers.length > 0 && (
        <section aria-labelledby="providers-heading" className="mt-8">
          <h2 id="providers-heading" className="text-lg font-bold text-ink">
            Matching providers
          </h2>
          <ul className="mt-3 flex gap-3 overflow-x-auto pb-2 [scrollbar-width:thin]">
            {result.providers.map((p) => (
              <li key={p.slug} className="shrink-0">
                <Link
                  href={`/providers/${p.slug}`}
                  className="flex w-60 items-center gap-3 rounded-xl border border-line bg-surface p-3 hover:border-primary"
                >
                  <ProviderMark name={p.name} hue={p.hue} logoUrl={p.logoUrl} />
                  <span className="min-w-0">
                    <span className="block truncate font-semibold text-ink">
                      <Highlight text={p.name} ranges={p.highlight} />
                    </span>
                    <span className="block truncate text-sm text-ink-soft">
                      {plural(p.couponCount, "coupon")}
                      {p.categoryNames ? ` in ${p.categoryNames}` : ""}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-[15rem_1fr]">
        <aside aria-label="Filters" className="hidden lg:block">
          <div className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto pb-6">
            <FilterPanel base={base} result={result} />
          </div>
        </aside>

        <section aria-label="Coupons" className="min-w-0">
          <div className="relative flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
            <details className="lg:hidden">
              <summary className="flex h-10 cursor-pointer list-none items-center gap-2 rounded-lg border border-line bg-surface px-3 text-sm font-semibold text-ink [&::-webkit-details-marker]:hidden">
                <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M4 6h16M7 12h10M10 18h4" />
                </svg>
                Filters{filters > 0 && ` (${filters})`}
              </summary>
              <div className="absolute inset-x-0 z-20 mt-2 max-h-[70vh] overflow-y-auto rounded-xl border border-line bg-surface p-3 shadow-xl">
                <FilterPanel base={base} result={result} />
                <CloseDrawerButton total={result.total} />
              </div>
            </details>
            <p className="text-sm text-ink-soft" aria-live="polite">
              {plural(result.total, "coupon")}
              {result.totalPages > 1 && `, page ${result.page} of ${result.totalPages}`}
            </p>
            <SortSelect key={`${state.sort}-${state.q}`} base={base} state={state} />
          </div>

          {chips.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {chips.map((c) => (
                <Link
                  key={c.label}
                  href={c.href}
                  scroll={false}
                  className="inline-flex items-center gap-1.5 rounded-full bg-primary-wash py-1 pr-2 pl-3 text-sm font-medium text-ink hover:bg-line"
                  aria-label={`Remove filter: ${c.label}`}
                >
                  {c.label}
                  <svg viewBox="0 0 24 24" aria-hidden="true" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                    <path d="M6 6l12 12M18 6 6 18" />
                  </svg>
                </Link>
              ))}
              <Link href={clearHref} scroll={false} className="text-sm font-semibold text-primary hover:underline">
                Clear filters
              </Link>
            </div>
          )}

          {result.coupons.length > 0 ? (
            <>
              <div className="mt-5 flex flex-col gap-4">
                {result.coupons.map((c) => (
                  <CouponTicket key={c.id} coupon={c} titleRanges={state.q ? highlightRanges(c.title, state.q) : []} />
                ))}
              </div>
              <Pagination base={base} state={state} page={result.page} totalPages={result.totalPages} />
            </>
          ) : filters > 0 ? (
            <div className="mt-6 rounded-2xl border border-dashed border-line bg-surface p-6 sm:p-8">
              <h2 className="text-xl font-bold text-ink">No coupons match these filters.</h2>
              <p className="mt-2 text-ink-soft">Remove a filter to see more coupons{state.q ? ` for “${state.q}”` : ""}.</p>
              <Link
                href={clearHref}
                className="mt-5 inline-flex h-11 items-center rounded-xl bg-primary px-5 font-semibold text-on-primary hover:bg-primary-strong"
              >
                Clear filters
              </Link>
            </div>
          ) : (
            empty
          )}
        </section>
      </div>
    </>
  );
}
