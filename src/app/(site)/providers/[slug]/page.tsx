import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CouponTabs } from "@/src/components/CouponTabs";
import { CouponTicket } from "@/src/components/CouponTicket";
import { ProviderMark } from "@/src/components/ProviderMark";
import { plural } from "@/src/lib/format";
import { getProviderPage, getSlugs } from "@/src/lib/catalog/queries";

export async function generateStaticParams() {
  return (await getSlugs()).providers.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/providers/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const data = await getProviderPage(slug);
  if (!data) return { title: "Provider not found" };
  const { provider, coupons } = data;
  const best = coupons[0];
  return {
    title: `${provider.name} coupons and promo codes`,
    description: `${plural(coupons.length, "working coupon")} for ${provider.name}${best ? `, including ${best.title.toLowerCase()}` : ""}. ${provider.description}`,
    alternates: { canonical: `/providers/${provider.slug}` },
  };
}

export default function ProviderPage({ params }: PageProps<"/providers/[slug]">) {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <Suspense fallback={<ProviderSkeleton />}>
        <ProviderContent params={params} />
      </Suspense>
    </main>
  );
}

async function ProviderContent({ params }: Pick<PageProps<"/providers/[slug]">, "params">) {
  const { slug } = await params;
  const data = await getProviderPage(slug);
  if (!data) notFound();
  const { provider, categories, coupons, expired, related } = data;
  const verified = coupons.filter((c) => c.isVerified).length;
  const codes = coupons.filter((c) => c.code).length;
  const tabs = categories
    .map((c) => ({ value: c.slug, label: c.name, count: coupons.filter((x) => x.category.slug === c.slug).length }))
    .filter((t) => t.count > 0);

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
          <li>
            <Link href="/providers" className="hover:text-primary hover:underline">
              Providers
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="text-ink">
            {provider.name}
          </li>
        </ol>
      </nav>

      <header className="mt-6 flex flex-col gap-5 sm:flex-row sm:items-center">
        <ProviderMark name={provider.name} hue={provider.hue} logoUrl={provider.logoUrl} size="lg" />
        <div className="min-w-0">
          <h1 className="type-display text-4xl leading-tight font-extrabold text-ink sm:text-5xl">{provider.name} coupons</h1>
          {provider.description && <p className="mt-1 max-w-2xl text-ink-soft">{provider.description}</p>}
          <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink">
            <span>
              <span className="font-semibold">{plural(coupons.length, "live coupon")}</span>, {codes} with codes
            </span>
            {verified > 0 && <span className="font-semibold text-verified">{verified} verified</span>}
            <a href={provider.websiteUrl} target="_blank" rel="nofollow noopener" className="font-semibold text-primary hover:underline">
              Visit {provider.name}
            </a>
          </p>
        </div>
      </header>

      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_16rem]">
        <div className="min-w-0">
          {coupons.length > 0 ? (
            <CouponTabs tabs={tabs} label="Category">
              {coupons.map((c) => (
                <div key={c.id} data-tab={c.category.slug}>
                  <CouponTicket coupon={c} showProvider={false} headingLevel={2} />
                </div>
              ))}
            </CouponTabs>
          ) : (
            <div className="rounded-2xl border border-dashed border-line bg-surface p-6">
              <h2 className="text-xl font-bold text-ink">No live {provider.name} coupons right now.</h2>
              <p className="mt-2 text-ink-soft">The codes below have expired. You can still visit {provider.name} for its current prices.</p>
            </div>
          )}

          {expired.length > 0 && (
            <section aria-labelledby="expired-heading" className="mt-12">
              <h2 id="expired-heading" className="text-xl font-bold text-ink">
                Recently expired
              </h2>
              <p className="mt-1 text-sm text-ink-soft">These codes have ended. Some providers still accept them for a while.</p>
              <div className="mt-4 flex flex-col gap-4">
                {expired.map((c) => (
                  <CouponTicket key={c.id} coupon={c} showProvider={false} />
                ))}
              </div>
            </section>
          )}
        </div>

        {related.length > 0 && (
          <aside aria-labelledby="related-heading">
            <h2 id="related-heading" className="text-lg font-bold text-ink">
              Similar providers
            </h2>
            <ul className="mt-3 flex flex-col gap-1">
              {related.map((r) => (
                <li key={r.slug}>
                  <Link href={`/providers/${r.slug}`} className="flex items-center gap-3 rounded-xl p-2 hover:bg-primary-wash">
                    <ProviderMark name={r.name} hue={r.hue} logoUrl={r.logoUrl} size="sm" />
                    <span className="min-w-0">
                      <span className="block truncate font-medium text-ink">{r.name}</span>
                      <span className="block text-sm text-ink-soft">{plural(r.couponCount, "coupon")}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </aside>
        )}
      </div>
    </>
  );
}

function ProviderSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading provider">
      <div className="skeleton h-4 w-48" />
      <div className="mt-6 flex items-center gap-5">
        <div className="skeleton size-20 rounded-2xl" />
        <div className="flex-1 space-y-3">
          <div className="skeleton h-10 w-80 max-w-full" />
          <div className="skeleton h-4 w-64 max-w-full" />
        </div>
      </div>
      <div className="mt-8 flex flex-col gap-4">
        {[0, 1, 2].map((i) => (
          <div key={i} className="skeleton h-36 rounded-2xl" />
        ))}
      </div>
    </div>
  );
}
