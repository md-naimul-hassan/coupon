import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { discountText, StatusBadge } from "@/src/components/CouponBits";
import { CouponTicket } from "@/src/components/CouponTicket";
import { expiryLabel, formatDate } from "@/src/lib/format";
import { getCouponPage } from "@/src/lib/catalog/queries";

export async function generateMetadata({ params }: PageProps<"/coupon/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const data = await getCouponPage(slug);
  if (!data) return { title: "Coupon not found" };
  const { coupon } = data;
  return {
    title: `${coupon.provider.name}: ${coupon.title}`,
    description: `${discountText(coupon)} at ${coupon.provider.name}. ${coupon.description}`.slice(0, 300),
    alternates: { canonical: `/coupon/${coupon.slug}` },
    // Expired coupons stay reachable for people with old links, but shouldn't rank.
    robots: coupon.state === "expired" ? { index: false, follow: true } : undefined,
  };
}

export default function CouponPage({ params }: PageProps<"/coupon/[slug]">) {
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
      <Suspense fallback={<div aria-busy="true" aria-label="Loading coupon" className="skeleton h-64 rounded-2xl" />}>
        <CouponContent params={params} />
      </Suspense>
    </main>
  );
}

async function CouponContent({ params }: Pick<PageProps<"/coupon/[slug]">, "params">) {
  const { slug } = await params;
  const data = await getCouponPage(slug);
  if (!data) notFound();
  const { coupon, more } = data;
  const expired = coupon.state === "expired";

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
            <Link href={`/coupons/${coupon.category.slug}`} className="hover:text-primary hover:underline">
              {coupon.category.name}
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link href={`/providers/${coupon.provider.slug}`} className="hover:text-primary hover:underline">
              {coupon.provider.name}
            </Link>
          </li>
        </ol>
      </nav>

      <h1 className="type-display mt-6 text-4xl leading-tight font-extrabold text-ink sm:text-5xl">{coupon.title}</h1>
      {expired && (
        <p role="note" className="mt-4 rounded-xl border border-line bg-paper px-4 py-3 text-ink">
          This coupon has expired. It may no longer work.{" "}
          <Link href={`/providers/${coupon.provider.slug}`} className="font-semibold text-primary hover:underline">
            See live {coupon.provider.name} coupons
          </Link>
        </p>
      )}

      <div className="mt-6">
        <CouponTicket coupon={coupon} headingLevel={2} />
      </div>

      <dl className="mt-8 grid gap-x-8 gap-y-4 rounded-2xl border border-line bg-surface p-5 sm:grid-cols-2">
        <Detail term="Discount">{discountText(coupon)}</Detail>
        <Detail term="Status">
          <StatusBadge coupon={coupon} withDate />
        </Detail>
        <Detail term="Ends">{coupon.expiresAt ? `${formatDate(coupon.expiresAt)} (${expiryLabel(coupon.expiresAt, coupon.daysLeft).toLowerCase()})` : "No end date"}</Detail>
        <Detail term="Code">{coupon.code ? <span className="font-mono font-bold">{coupon.code}</span> : "Not needed, the link applies the price"}</Detail>
        {coupon.terms && (
          <div className="sm:col-span-2">
            <dt className="text-sm text-ink-soft">Terms</dt>
            <dd className="mt-1 max-w-prose text-ink">{coupon.terms}</dd>
          </div>
        )}
      </dl>

      {more.length > 0 && (
        <section aria-labelledby="more-heading" className="mt-12">
          <h2 id="more-heading" className="text-2xl font-bold text-ink">
            More {coupon.provider.name} coupons
          </h2>
          <div className="mt-4 flex flex-col gap-4">
            {more.map((c) => (
              <CouponTicket key={c.id} coupon={c} showProvider={false} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}

function Detail({ term, children }: { term: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-ink-soft">{term}</dt>
      <dd className="mt-1 text-ink">{children}</dd>
    </div>
  );
}
