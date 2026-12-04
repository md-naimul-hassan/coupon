/** View models shared by server pages and client components. Plain JSON only (no Decimal, no Date). */

export type DiscountTypeValue = "PERCENTAGE" | "FIXED_AMOUNT" | "SPECIAL_PRICE" | "FREE_MONTHS" | "FREEBIE";
export type BillingPeriodValue = "MONTH" | "YEAR" | "ONCE";
export type CouponStatusValue = "ACTIVE" | "INACTIVE" | "EXPIRED";

export type Discount =
  | { type: "PERCENTAGE"; value: number }
  | { type: "FIXED_AMOUNT"; value: number }
  | { type: "SPECIAL_PRICE"; value: number }
  | { type: "FREE_MONTHS"; value: number }
  | { type: "FREEBIE"; label: string };

/** Whether a coupon can be used today, as shown to visitors. */
export type CouponState = "active" | "expired";

export interface ProviderRef {
  slug: string;
  name: string;
  hue: number;
  logoUrl: string | null;
}

export interface CategoryRef {
  slug: string;
  name: string;
}

export interface CouponView {
  id: string;
  slug: string;
  title: string;
  description: string;
  code: string | null;
  discount: Discount;
  billingPeriod: BillingPeriodValue | null;
  terms: string;
  /** ISO date (yyyy-mm-dd), or null when there is no end date. */
  expiresAt: string | null;
  /** Whole days from today to expiresAt, computed when the data was read. Negative once past. */
  daysLeft: number | null;
  isVerified: boolean;
  /** ISO timestamp of the last verification. */
  verifiedAt: string | null;
  isFeatured: boolean;
  isTrending: boolean;
  state: CouponState;
  clicks: number;
  provider: ProviderRef;
  category: CategoryRef;
}

export interface ProviderSummary extends ProviderRef {
  couponCount: number;
  categoryNames: string[];
}

export interface CategorySummary extends CategoryRef {
  headline: string;
  description: string;
  couponCount: number;
  providerCount: number;
  /** Largest percentage currently on offer, 0 if none. */
  bestPercent: number;
}
