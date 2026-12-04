import { discountParts, formatDate, money } from "@/src/lib/format";
import type { CouponView } from "@/src/lib/catalog/types";

/** Small pieces shared by coupon tickets, lists and the coupon page. */

/** Verified (green seal), unverified (hollow ring) or expired (struck clock). Text always names the state. */
export function StatusBadge({ coupon, withDate = false }: { coupon: CouponView; withDate?: boolean }) {
  if (coupon.state === "expired") {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-line/70 px-1.5 py-0.5 text-[13px] font-semibold text-ink-soft">
        <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.6">
          <circle cx="8" cy="8" r="6" />
          <path d="M3.5 12.5l9-9" strokeLinecap="round" />
        </svg>
        Expired
      </span>
    );
  }
  if (coupon.isVerified) {
    return (
      <span className="inline-flex items-center gap-1 font-semibold text-verified" title={coupon.verifiedAt ? `Checked ${formatDate(coupon.verifiedAt)}` : undefined}>
        <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5" fill="currentColor">
          <path d="M8 1.2 9.6 2.5l2-.2.7 1.9 1.8 1-.4 2L14.8 9l-1.4 1.5.1 2-1.9.6-1 1.8-2-.5L7 15l-1.3-1.6-2-.2-.6-1.9-1.8-1 .5-2L.6 6.9 2 5.5l-.1-2 1.9-.6 1-1.8 2 .5z" />
          <path d="m5.2 8.2 1.9 1.9 3.8-3.8" stroke="var(--surface)" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        </svg>
        Verified{withDate && coupon.verifiedAt ? ` ${formatDate(coupon.verifiedAt)}` : ""}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-ink-soft">
      <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.6">
        <circle cx="8" cy="8" r="5.5" strokeDasharray="2.2 1.8" />
      </svg>
      Not verified yet
    </span>
  );
}

/** "$5.98 first year" style text for metadata and tables. */
export function discountText(coupon: CouponView) {
  const { figure, caption } = discountParts(coupon.discount, coupon.billingPeriod);
  return `${figure} ${caption}`;
}

export { money };
