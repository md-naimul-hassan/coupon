import { normalize } from "@/src/lib/search/text";
import type { DiscountTypeValue } from "./types";

/**
 * Derived columns written alongside every insert/update of a provider or coupon.
 * Use these from every write path (seed, admin, imports) so search and sorting stay consistent.
 */

export function providerSearchFields(name: string, aliases: string[]) {
  const searchName = normalize(name);
  const normAliases = aliases.map(normalize).filter(Boolean);
  return {
    searchName,
    // "|" never survives normalize(), so it is a safe separator; each alias is scored on its own.
    searchAliases: normAliases.join("|"),
    searchCompact: [searchName, ...normAliases].map((s) => s.replace(/ /g, "")).join(" "),
  };
}

export function couponDerivedFields(input: {
  title: string;
  description: string;
  couponCode: string | null;
  discountType: DiscountTypeValue;
  discountValue: number | null;
}) {
  return {
    searchTitle: normalize(input.title),
    searchDescription: normalize(input.description),
    searchCode: input.couponCode ? normalize(input.couponCode).replace(/ /g, "") : "",
    discountPercent: input.discountType === "PERCENTAGE" ? Math.round(input.discountValue ?? 0) : 0,
    discountWeight: discountWeight(input.discountType, input.discountValue),
  };
}

/** A rough common scale (≈ percent) so different discount types can be sorted together. */
export function discountWeight(type: DiscountTypeValue, value: number | null): number {
  const v = value ?? 0;
  switch (type) {
    case "PERCENTAGE":
      return v;
    case "FIXED_AMOUNT":
      return Math.min(70, v * 1.5);
    case "FREE_MONTHS":
      return Math.min(70, v * 8);
    case "SPECIAL_PRICE":
      // Very low intro prices ($0.99 domains, $1.99/mo hosting) are the big headline deals.
      return v <= 1 ? 75 : v <= 3 ? 60 : v <= 6 ? 40 : 20;
    case "FREEBIE":
      return 10;
  }
}

/** "Porchlight Domains: 82% off .com!" → "porchlight-domains-82-off-com" */
export function slugify(input: string, maxLength = 80): string {
  return normalize(input).replace(/ /g, "-").slice(0, maxLength).replace(/-+$/, "");
}
