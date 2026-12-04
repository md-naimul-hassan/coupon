import Link from "next/link";
import { discountParts, expiryLabel } from "@/src/lib/format";
import type { CouponView } from "@/src/lib/catalog/types";

/**
 * Homepage banner: the best live deal as a large blue ticket, with the top deals from the other
 * categories fanned out behind it. Built from catalogue data, so it changes as coupons change.
 */
export function HeroDeals({ deals }: { deals: CouponView[] }) {
  const [top, ...rest] = deals;
  if (!top) return null;
  const [second, third] = rest;

  return (
    <div className="hero-deals relative mx-auto h-[25rem] w-full max-w-[26rem]">
      {/* Soft disc that grounds the stack. */}
      <span aria-hidden="true" className="absolute inset-x-4 top-10 bottom-0 rounded-full bg-primary-wash" />
      {second && <SideTicket coupon={second} className="hero-deal-back-a top-2 right-0" />}
      {third && <SideTicket coupon={third} className="hero-deal-back-b top-6 left-0" />}
      <MainTicket coupon={top} />
    </div>
  );
}

function MainTicket({ coupon }: { coupon: CouponView }) {
  const { figure, caption } = discountParts(coupon.discount, coupon.billingPeriod);
  return (
    <Link
      href={`/coupon/${coupon.slug}`}
      className="hero-deal-main group absolute bottom-1 left-1/2 w-[19.5rem] rounded-3xl"
      aria-label={`Best deal: ${figure} ${caption}, ${coupon.title} at ${coupon.provider.name}`}
    >
      <span className="block transition-transform duration-200 group-hover:-translate-y-1 motion-reduce:transition-none">
        <span className="hero-deal-cut block rounded-3xl bg-primary text-on-primary">
          <span className="block px-6 pt-5 pb-4">
            <span className="inline-flex items-center rounded-full bg-on-primary/15 px-2.5 py-1 text-[13px] font-semibold">
              {coupon.category.name} deal
            </span>
            <span className="mt-3 flex items-end gap-2">
              <span className={`type-display leading-[0.82] font-extrabold ${figure.length > 3 ? "text-[5rem]" : "text-[6.5rem]"}`}>
                {figure}
              </span>
              <span className="pb-1.5 text-2xl leading-none font-bold">{caption}</span>
            </span>
            <span className="mt-3 line-clamp-2 block font-semibold">{coupon.title}</span>
            <span className="mt-1 block text-sm opacity-85">
              {coupon.provider.name}
              {coupon.isVerified ? ", verified" : ""}
            </span>
          </span>
          <span className="flex h-[4.75rem] items-center justify-between gap-3 border-t-2 border-dashed border-on-primary/35 px-6">
            {coupon.code ? (
              <span className="rounded-lg border-2 border-dashed border-on-primary/60 px-2.5 py-1 font-mono text-[15px] font-bold tracking-wider">
                {coupon.code}
              </span>
            ) : (
              <span className="font-semibold">No code needed</span>
            )}
            <span className="text-right text-sm font-medium opacity-85">{expiryLabel(coupon.expiresAt, coupon.daysLeft)}</span>
          </span>
        </span>
        <Starburst />
      </span>
    </Link>
  );
}

function SideTicket({ coupon, className }: { coupon: CouponView; className: string }) {
  const { figure, caption } = discountParts(coupon.discount, coupon.billingPeriod);
  return (
    <Link
      href={`/coupon/${coupon.slug}`}
      className={`absolute flex w-[12.75rem] overflow-hidden rounded-2xl border border-line bg-surface shadow-[0_14px_30px_-18px_var(--shadow)] hover:border-primary ${className}`}
      aria-label={`${figure} ${caption}, ${coupon.title} at ${coupon.provider.name}`}
    >
      <span className="flex w-[4.75rem] shrink-0 flex-col items-center justify-start border-r-2 border-dashed border-[var(--stub-edge)] bg-stub px-1 pt-4 pb-10 text-center text-stub-ink">
        <span className={`type-display leading-none font-extrabold ${figure.length > 4 ? "text-xl" : "text-[1.75rem]"}`}>{figure}</span>
        <span className="mt-0.5 text-xs leading-tight font-semibold">{caption}</span>
      </span>
      <span className="flex min-w-0 flex-1 flex-col justify-start gap-1.5 p-2.5 pb-10">
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold text-ink">{coupon.provider.name}</span>
          <span className="block text-xs text-ink-soft">{coupon.category.name}</span>
        </span>
        <span className="line-clamp-2 text-[13px] leading-snug text-ink-soft">{coupon.title}</span>
      </span>
    </Link>
  );
}

/** Seal in the corner of the main ticket. Points are computed once at module load. */
const STAR_POINTS = Array.from({ length: 32 }, (_, i) => {
  const r = i % 2 === 0 ? 50 : 42;
  const a = (Math.PI * 2 * i) / 32 - Math.PI / 2;
  return `${(50 + r * Math.cos(a)).toFixed(2)},${(50 + r * Math.sin(a)).toFixed(2)}`;
}).join(" ");

function Starburst() {
  return (
    <span aria-hidden="true" className="hero-deal-seal absolute -top-7 -right-7 grid size-[5.75rem] place-items-center">
      <svg viewBox="0 0 100 100" className="absolute inset-0 size-full">
        <polygon points={STAR_POINTS} fill="var(--surface)" stroke="var(--primary)" strokeWidth="2" />
      </svg>
      <span className="relative text-center text-[15px] leading-[1.05] font-extrabold text-primary-strong">
        Best
        <br />
        deal
      </span>
    </span>
  );
}
