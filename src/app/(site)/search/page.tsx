import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CouponListing } from "@/src/components/CouponListing";
import { SearchCombobox } from "@/src/components/search/SearchCombobox";
import { SearchSkeleton } from "@/src/components/search/results/SearchSkeleton";
import { getCategories, getProviders } from "@/src/lib/catalog/queries";
import { parseSearchParams } from "@/src/lib/search/params";
import { getSearchResults } from "@/src/lib/search/queries";

export async function generateMetadata({ searchParams }: PageProps<"/search">): Promise<Metadata> {
  const { q } = parseSearchParams(await searchParams);
  return {
    title: q ? `Coupons for “${q}”` : "All coupons",
    // Result pages are thin duplicates of category and provider pages; keep them out of the index.
    robots: { index: false, follow: true },
  };
}

export default function SearchPage({ searchParams }: PageProps<"/search">) {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <Suspense fallback={<SearchSkeleton />}>
        <SearchResults searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function SearchResults({ searchParams }: Pick<PageProps<"/search">, "searchParams">) {
  const params = parseSearchParams(await searchParams);
  const result = await getSearchResults(params);
  const { q } = result.params;
  const categoryName = result.facets.category.find((c) => c.value === result.params.category)?.label;

  return (
    <>
      <div className="max-w-2xl">
        <h1 className="type-display text-4xl leading-tight font-extrabold break-words text-ink sm:text-5xl">
          {q ? <>Coupons for “{q}”</> : categoryName ? <>{categoryName} coupons</> : <>All coupons</>}
        </h1>
        <div className="mt-5">
          <SearchCombobox key={q} variant="page" defaultValue={q} />
        </div>
      </div>
      <CouponListing base="/search" result={result} empty={<NoMatches query={q} didYouMean={result.didYouMean} />} />
    </>
  );
}

async function NoMatches({ query, didYouMean }: { query: string; didYouMean: string[] }) {
  const [categories, providers] = await Promise.all([getCategories(), getProviders()]);
  return (
    <div className="mt-6 rounded-2xl border border-dashed border-line bg-surface p-6 sm:p-8">
      <h2 className="text-xl font-bold text-ink">{query ? <>Nothing matches “{query}”.</> : <>No coupons are live right now.</>}</h2>
      {didYouMean.length > 0 ? (
        <p className="mt-2 text-ink-soft">
          Did you mean{" "}
          {didYouMean.map((name, i) => (
            <span key={name}>
              {i > 0 && (i === didYouMean.length - 1 ? " or " : ", ")}
              <Link href={`/search?q=${encodeURIComponent(name)}`} className="font-semibold text-primary hover:underline">
                {name}
              </Link>
            </span>
          ))}
          ?
        </p>
      ) : (
        <p className="mt-2 text-ink-soft">Check the spelling, or search for the provider’s name without “.com”.</p>
      )}
      <p className="mt-6 text-sm font-semibold text-ink">Browse instead</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {categories.map((c) => (
          <Link
            key={c.slug}
            href={`/coupons/${c.slug}`}
            className="rounded-full border border-line px-3 py-1 text-sm font-medium text-ink hover:border-primary hover:text-primary"
          >
            {c.headline}
          </Link>
        ))}
        {providers.slice(0, 5).map((p) => (
          <Link
            key={p.slug}
            href={`/providers/${p.slug}`}
            className="rounded-full border border-line px-3 py-1 text-sm font-medium text-ink hover:border-primary hover:text-primary"
          >
            {p.name}
          </Link>
        ))}
      </div>
    </div>
  );
}
