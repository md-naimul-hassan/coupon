import type { Metadata } from "next";
import Link from "next/link";
import { CategoryGlyph } from "@/src/components/CategoryGlyph";
import { StatusBadge } from "@/src/components/CouponBits";
import { CouponTicket } from "@/src/components/CouponTicket";
import { HeroDeals } from "@/src/components/HeroDeals";
import { ProviderMark } from "@/src/components/ProviderMark";
import { SearchCombobox } from "@/src/components/search/SearchCombobox";
import { discountParts, expiryLabel, plural } from "@/src/lib/format";
import { getHome } from "@/src/lib/catalog/queries";
import type { CouponView } from "@/src/lib/catalog/types";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};


export default async function Home() {
  const { featured, trending, endingSoon, providers, categories, topDeals } = await getHome();

  return (
    <main className="mx-auto w-full max-w-6xl px-4 sm:px-6">
      <section className="grid items-center gap-x-10 gap-y-12 pt-12 pb-10 sm:pt-20 sm:pb-14 lg:grid-cols-[minmax(0,1fr)_26rem]">
        <div>
          <h1 className="type-display max-w-4xl text-5xl leading-[0.95] font-extrabold text-ink sm:text-7xl">
            Coupons for domains, hosting and VPNs.
          </h1>
          <p className="mt-5 max-w-xl text-lg text-ink-soft">
            Every coupon shows today’s discount or price, when the offer ends, and whether we’ve checked that it works.
          </p>
          <div className="mt-8 max-w-2xl">
            <SearchCombobox variant="hero" />
          </div>
        </div>
        <div className="hidden md:block">
          <HeroDeals deals={topDeals} />
        </div>
      </section>

      <section aria-label="Categories" className="grid gap-3 sm:grid-cols-3">
        {categories.map((c) => (
          <Link
            key={c.slug}
            href={`/coupons/${c.slug}`}
            className="group flex items-center gap-4 rounded-2xl border border-line bg-surface p-5 hover:border-primary sm:flex-col sm:items-start"
          >
            <CategoryGlyph slug={c.slug} className="size-14 shrink-0" />
            <span className="min-w-0">
              <span className="block text-xl font-bold text-ink group-hover:text-primary">{c.headline}</span>
              <span className="mt-1 block text-sm text-ink-soft">
                {plural(c.couponCount, "coupon")} from {plural(c.providerCount, "provider")}
              </span>
              {c.bestPercent > 0 && <span className="mt-2 block text-sm font-semibold text-ink">Up to {c.bestPercent}% off</span>}
            </span>
          </Link>
        ))}
      </section>

      {featured.length > 0 && (
        <section aria-labelledby="featured-heading" className="mt-14">
          <div className="flex items-baseline justify-between gap-4">
            <h2 id="featured-heading" className="text-2xl font-bold text-ink">
              Featured coupons
            </h2>
            <Link href="/search?sort=discount" className="text-sm font-semibold text-primary hover:underline">
              See all coupons
            </Link>
          </div>
          <div className="mt-5 flex flex-col gap-4">
            {featured.map((c) => (
              <CouponTicket key={c.id} coupon={c} />
            ))}
          </div>
        </section>
      )}

      <div className="mt-14 grid gap-10 lg:grid-cols-2">
        {trending.length > 0 && (
          <section aria-labelledby="trending-heading">
            <h2 id="trending-heading" className="text-2xl font-bold text-ink">
              Trending this week
            </h2>
            <CouponList coupons={trending} />
          </section>
        )}
        {endingSoon.length > 0 && (
          <section aria-labelledby="ending-heading">
            <div className="flex items-baseline justify-between gap-4">
              <h2 id="ending-heading" className="text-2xl font-bold text-ink">
                Verified and ending soon
              </h2>
              <Link href="/search?sort=ending&verified=1" className="text-sm font-semibold text-primary hover:underline">
                See more
              </Link>
            </div>
            <CouponList coupons={endingSoon} />
          </section>
        )}
      </div>

      <section aria-labelledby="providers-heading" className="mt-14">
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="providers-heading" className="text-2xl font-bold text-ink">
            Popular providers
          </h2>
          <Link href="/providers" className="text-sm font-semibold text-primary hover:underline">
            All providers
          </Link>
        </div>
        <ul className="mt-5 grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 md:grid-cols-4">
          {providers.map((p) => (
            <li key={p.slug}>
              <Link
                href={`/providers/${p.slug}`}
                className="flex items-center gap-3 rounded-xl border border-line bg-surface p-3 hover:border-primary"
              >
                <ProviderMark name={p.name} hue={p.hue} logoUrl={p.logoUrl} />
                <span className="min-w-0">
                  <span className="block truncate font-semibold text-ink">{p.name}</span>
                  <span className="block truncate text-sm text-ink-soft">
                    {plural(p.couponCount, "coupon")}, {p.categoryNames.join(", ")}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}

/** Compact rows: discount figure, title, provider and expiry. */
function CouponList({ coupons }: { coupons: CouponView[] }) {
  return (
    <ol className="mt-4 divide-y divide-line rounded-2xl border border-line bg-surface">
      {coupons.map((c) => {
        const { figure, caption } = discountParts(c.discount, c.billingPeriod);
        return (
          <li key={c.id}>
            <Link href={`/coupon/${c.slug}`} className="flex items-center gap-4 px-4 py-3 hover:bg-primary-wash">
              <span className="w-16 shrink-0 text-center leading-none">
                <span className="type-display block text-2xl font-extrabold text-ink">{figure}</span>
                <span className="mt-0.5 block text-xs text-ink-soft">{caption}</span>
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold text-ink">{c.title}</span>
                <span className="mt-0.5 flex flex-wrap items-center gap-x-3 text-[13px] text-ink-soft">
                  <span>{c.provider.name}</span>
                  <StatusBadge coupon={c} />
                  <span>{expiryLabel(c.expiresAt, c.daysLeft)}</span>
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
