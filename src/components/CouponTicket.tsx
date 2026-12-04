import Link from "next/link";
import { compactNumber, discountParts, expiryLabel } from "@/src/lib/format";
import type { CouponView } from "@/src/lib/catalog/types";
import type { HighlightRanges } from "@/src/lib/search/types";
import { CopyCode } from "./CopyCode";
import { StatusBadge } from "./CouponBits";
import { ProviderMark } from "./ProviderMark";
import { Highlight } from "./search/Highlight";

/**
 * A coupon drawn as a ticket: discount stub, perforated seam, details, then the code and the deal link.
 * `showProvider` names the provider (listings); provider pages leave it out.
 */
export function CouponTicket({
  coupon,
  showProvider = true,
  titleRanges = [],
  headingLevel = 3,
}: {
  coupon: CouponView;
  showProvider?: boolean;
  titleRanges?: HighlightRanges;
  headingLevel?: 2 | 3;
}) {
  const { figure, caption } = discountParts(coupon.discount, coupon.billingPeriod);
  const long = figure.length > 4;
  const expired = coupon.state === "expired";
  const Heading = `h${headingLevel}` as const;
  const soon = !expired && coupon.daysLeft !== null && coupon.daysLeft <= 3;

  return (
    <article
      id={coupon.slug}
      data-state={coupon.state}
      className="ticket flex scroll-mt-24 rounded-2xl border border-line bg-surface [--stub-w:6.25rem] sm:[--stub-w:8rem]"
    >
      <span className="ticket-notch" data-pos="top" aria-hidden="true" />
      <span className="ticket-notch" data-pos="bottom" aria-hidden="true" />
      <div className="ticket-stub flex w-[var(--stub-w)] shrink-0 flex-col items-center justify-center rounded-l-2xl px-2 py-5 text-center">
        <span className={`type-display leading-none font-extrabold ${long ? "text-[1.7rem] sm:text-4xl" : "text-4xl sm:text-5xl"}`}>
          {figure}
        </span>
        <span className="mt-1 text-sm leading-tight font-semibold">{caption}</span>
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-4 p-4 sm:p-5 md:flex-row md:items-center md:gap-6">
        <div className="min-w-0 flex-1">
          {showProvider && (
            <p className="flex items-center gap-2 text-sm">
              <ProviderMark name={coupon.provider.name} hue={coupon.provider.hue} logoUrl={coupon.provider.logoUrl} size="sm" />
              <Link href={`/providers/${coupon.provider.slug}`} className="font-semibold text-ink hover:text-primary hover:underline">
                {coupon.provider.name}
              </Link>
              <span className="text-ink-soft">{coupon.category.name}</span>
            </p>
          )}
          <Heading className={`mt-2 text-lg leading-snug font-semibold ${expired ? "text-ink-soft" : "text-ink"}`}>
            <Link href={`/coupon/${coupon.slug}`} className="hover:text-primary hover:underline">
              <Highlight text={coupon.title} ranges={titleRanges} />
            </Link>
          </Heading>
          {coupon.description && <p className="mt-1 line-clamp-2 text-sm text-ink-soft">{coupon.description}</p>}
          <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-ink-soft">
            <StatusBadge coupon={coupon} />
            <span className={soon ? "font-semibold text-danger" : undefined}>{expiryLabel(coupon.expiresAt, coupon.daysLeft)}</span>
            {coupon.clicks > 0 && <span>Used {compactNumber(coupon.clicks)} times</span>}
          </p>
        </div>

        <div className="flex shrink-0 flex-col gap-2 md:w-52">
          {coupon.code ? (
            <CopyCode code={coupon.code} label={coupon.title} muted={expired} />
          ) : (
            <p className="flex h-11 items-center justify-center rounded-xl bg-paper px-3 text-center text-sm text-ink-soft">
              No code needed
            </p>
          )}
          <DealLink coupon={coupon} />
        </div>
      </div>
    </article>
  );
}

/** "Get deal" goes through /go/[id], which counts the click and redirects to the provider. */
export function DealLink({ coupon, className = "" }: { coupon: CouponView; className?: string }) {
  const expired = coupon.state === "expired";
  return (
    <a
      href={`/go/${coupon.id}`}
      target="_blank"
      rel="nofollow sponsored noopener"
      className={`flex h-11 items-center justify-center gap-2 rounded-xl border px-4 font-semibold ${
        expired ? "border-line text-ink-soft hover:text-ink" : "border-primary text-primary hover:bg-primary-wash"
      } ${className}`}
    >
      {expired ? `Visit ${coupon.provider.name}` : "Get deal"}
      <span className="sr-only"> (opens {coupon.provider.name} in a new tab)</span>
      <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
        <path d="M6 3h7v7M13 3 4 12" />
      </svg>
    </a>
  );
}
