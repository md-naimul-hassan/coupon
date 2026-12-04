import type { Prisma } from "@/src/generated/prisma/client";
import { daysUntil } from "@/src/lib/format";
import type { BillingPeriodValue, CouponState, CouponStatusValue, CouponView, Discount, DiscountTypeValue } from "./types";

/** Converts database rows (Prisma models or raw SQL JSON) into plain CouponView objects. */

export const couponInclude = {
  provider: { select: { slug: true, name: true, hue: true, logoUrl: true } },
  category: { select: { slug: true, name: true } },
} satisfies Prisma.CouponInclude;

export type CouponWithRefs = Prisma.CouponGetPayload<{ include: typeof couponInclude }>;

type Num = Prisma.Decimal | number | string | null;

const toNumber = (v: Num): number | null => (v === null || v === undefined ? null : Number(v));

export function toIsoDate(d: Date | string | null): string | null {
  if (!d) return null;
  if (typeof d === "string") return d.slice(0, 10);
  return d.toISOString().slice(0, 10);
}

export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function buildDiscount(type: DiscountTypeValue, value: Num, freebie: string | null): Discount {
  if (type === "FREEBIE") return { type, label: freebie || "extra" };
  return { type, value: toNumber(value) ?? 0 };
}

/** Expired when an admin said so or the end date has passed. */
export function couponState(status: CouponStatusValue, expiresAt: string | null, today = todayIso()): CouponState {
  if (status === "EXPIRED") return "expired";
  if (expiresAt && expiresAt < today) return "expired";
  return "active";
}

export function fromPrisma(c: CouponWithRefs): CouponView {
  const expiresAt = toIsoDate(c.expirationDate);
  return {
    id: c.id,
    slug: c.slug,
    title: c.title,
    description: c.description,
    code: c.couponCode,
    discount: buildDiscount(c.discountType, c.discountValue, c.freebie),
    billingPeriod: c.billingPeriod,
    terms: c.terms,
    expiresAt,
    daysLeft: expiresAt ? daysUntil(expiresAt, todayIso()) : null,
    isVerified: c.isVerified,
    verifiedAt: c.verifiedAt?.toISOString() ?? null,
    isFeatured: c.isFeatured,
    isTrending: c.isTrending,
    state: couponState(c.status, expiresAt),
    clicks: c.clicks,
    provider: c.provider,
    category: c.category,
  };
}

/** Row shape produced by the search SQL (json_agg keeps snake_case column names). */
export type CouponSqlRow = {
  id: string;
  slug: string;
  title: string;
  description: string;
  coupon_code: string | null;
  discount_type: DiscountTypeValue;
  discount_value: number | string | null;
  billing_period: BillingPeriodValue | null;
  freebie: string | null;
  terms: string;
  expiration_date: string | null;
  is_verified: boolean;
  verified_at: string | null;
  is_featured: boolean;
  is_trending: boolean;
  status: CouponStatusValue;
  clicks: number;
  provider_slug: string;
  provider_name: string;
  provider_hue: number;
  provider_logo: string | null;
  category_slug: string;
  category_name: string;
};

export function fromSql(r: CouponSqlRow): CouponView {
  const expiresAt = toIsoDate(r.expiration_date);
  return {
    id: r.id,
    slug: r.slug,
    title: r.title,
    description: r.description,
    code: r.coupon_code,
    discount: buildDiscount(r.discount_type, r.discount_value, r.freebie),
    billingPeriod: r.billing_period,
    terms: r.terms,
    expiresAt,
    daysLeft: expiresAt ? daysUntil(expiresAt, todayIso()) : null,
    isVerified: r.is_verified,
    verifiedAt: r.verified_at,
    isFeatured: r.is_featured,
    isTrending: r.is_trending,
    state: couponState(r.status, expiresAt),
    clicks: r.clicks,
    provider: { slug: r.provider_slug, name: r.provider_name, hue: r.provider_hue, logoUrl: r.provider_logo },
    category: { slug: r.category_slug, name: r.category_name },
  };
}
