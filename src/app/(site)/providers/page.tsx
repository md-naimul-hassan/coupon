import type { Metadata } from "next";
import Link from "next/link";
import { CategoryGlyph } from "@/src/components/CategoryGlyph";
import { ProviderMark } from "@/src/components/ProviderMark";
import { plural } from "@/src/lib/format";
import { getCategories, getProviders } from "@/src/lib/catalog/queries";

export const metadata: Metadata = {
  title: "Domain registrars, web hosts and VPN providers",
  description: "Every provider we track coupons for, grouped by what they sell.",
  alternates: { canonical: "/providers" },
};

export default async function ProvidersPage() {
  const [providers, categories] = await Promise.all([getProviders(), getCategories()]);

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <h1 className="type-display max-w-3xl text-4xl leading-tight font-extrabold text-ink sm:text-6xl">Providers</h1>
      <p className="mt-3 max-w-xl text-lg text-ink-soft">
        {plural(providers.length, "provider")} with live coupons. Pick one to see every code, including the ones that just expired.
      </p>

      <div className="mt-10 flex flex-col gap-12">
        {categories.map((cat) => {
          const list = providers.filter((p) => p.categoryNames.includes(cat.name));
          if (!list.length) return null;
          return (
            <section key={cat.slug} aria-labelledby={`p-${cat.slug}`}>
              <div className="flex items-center gap-3 border-b border-line pb-3">
                <CategoryGlyph slug={cat.slug} className="size-9" />
                <h2 id={`p-${cat.slug}`} className="text-2xl font-bold text-ink">
                  {cat.name}
                </h2>
                <Link href={`/coupons/${cat.slug}`} className="ml-auto text-sm font-semibold text-primary hover:underline">
                  {cat.headline}
                </Link>
              </div>
              <ul className="mt-4 grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 md:grid-cols-3">
                {list.map((p) => (
                  <li key={p.slug}>
                    <Link href={`/providers/${p.slug}`} className="flex items-center gap-3 rounded-xl border border-line bg-surface p-3 hover:border-primary">
                      <ProviderMark name={p.name} hue={p.hue} logoUrl={p.logoUrl} />
                      <span className="min-w-0">
                        <span className="block truncate font-semibold text-ink">{p.name}</span>
                        <span className="block text-sm text-ink-soft">{plural(p.couponCount, "live coupon")}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </main>
  );
}
