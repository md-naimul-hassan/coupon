import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CategoryGlyph } from "@/src/components/CategoryGlyph";
import { CouponListing } from "@/src/components/CouponListing";
import { ProviderMark } from "@/src/components/ProviderMark";
import { SearchSkeleton } from "@/src/components/search/results/SearchSkeleton";
import { plural } from "@/src/lib/format";
import { getCategories, getCategoryPage } from "@/src/lib/catalog/queries";
import { parseSearchParams } from "@/src/lib/search/params";
import { getSearchResults } from "@/src/lib/search/queries";

export async function generateStaticParams() {
  return (await getCategories()).map((c) => ({ category: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/coupons/[category]">): Promise<Metadata> {
  const { category: slug } = await params;
  const data = await getCategoryPage(slug);
  if (!data) return { title: "Category not found" };
  const { category } = data;
  return {
    title: `${category.headline}: ${plural(category.couponCount, "working code")}`,
    description: category.description,
    alternates: { canonical: `/coupons/${category.slug}` },
  };
}

export default function CategoryPage({ params, searchParams }: PageProps<"/coupons/[category]">) {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <Suspense fallback={<SearchSkeleton />}>
        <CategoryContent params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function CategoryContent({ params, searchParams }: PageProps<"/coupons/[category]">) {
  const { category: slug } = await params;
  const data = await getCategoryPage(slug);
  if (!data) notFound();
  const { category, providers, others } = data;
  const base = `/coupons/${category.slug}`;
  const result = await getSearchResults(parseSearchParams(await searchParams, { category: category.slug }));

  return (
    <>
      <nav aria-label="Breadcrumb" className="text-sm text-ink-soft">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <Link href="/" className="hover:text-primary hover:underline">
              Home
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="text-ink">
            {category.headline}
          </li>
        </ol>
      </nav>

      <header className="mt-6 flex flex-col gap-5 sm:flex-row sm:items-start">
        <CategoryGlyph slug={category.slug} className="size-16 shrink-0 sm:size-20" />
        <div className="max-w-2xl">
          <h1 className="type-display text-4xl leading-tight font-extrabold text-ink sm:text-6xl">{category.headline}</h1>
          <p className="mt-3 text-lg text-ink-soft">{category.description}</p>
          <p className="mt-3 text-sm text-ink">
            <span className="font-semibold">{plural(category.couponCount, "live coupon")}</span> from{" "}
            {plural(category.providerCount, "provider")}
            {category.bestPercent > 0 && <>, up to {category.bestPercent}% off</>}
          </p>
        </div>
      </header>

      {providers.length > 0 && (
        <section aria-labelledby="cat-providers" className="mt-8">
          <h2 id="cat-providers" className="sr-only">
            {category.name} providers
          </h2>
          <ul className="flex flex-wrap gap-2">
            {providers.map((p) => (
              <li key={p.slug}>
                <Link
                  href={`/providers/${p.slug}`}
                  className="flex items-center gap-2 rounded-full border border-line bg-surface py-1 pr-3 pl-1 text-sm font-medium text-ink hover:border-primary"
                >
                  <ProviderMark name={p.name} hue={p.hue} logoUrl={p.logoUrl} size="sm" />
                  {p.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <CouponListing
        base={base}
        result={result}
        empty={
          <div className="mt-6 rounded-2xl border border-dashed border-line bg-surface p-6 sm:p-8">
            <h2 className="text-xl font-bold text-ink">No {category.name.toLowerCase()} coupons are live right now.</h2>
            <p className="mt-2 text-ink-soft">New codes are added every week. In the meantime, browse another category.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {others.map((o) => (
                <Link key={o.slug} href={`/coupons/${o.slug}`} className="rounded-full border border-line px-3 py-1 text-sm font-medium text-ink hover:border-primary">
                  {o.headline}
                </Link>
              ))}
            </div>
          </div>
        }
      />
    </>
  );
}
