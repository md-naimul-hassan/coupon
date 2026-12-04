import type { CouponView } from "@/src/lib/catalog/types";

/** [start, end) character ranges to highlight in a display string. */
export type HighlightRanges = Array<[number, number]>;

export interface ProviderSuggestion {
  kind: "provider";
  slug: string;
  name: string;
  categoryNames: string;
  couponCount: number;
  hue: number;
  logoUrl: string | null;
  highlight: HighlightRanges;
}

export interface CategorySuggestion {
  kind: "category";
  slug: string;
  name: string;
  couponCount: number;
  highlight: HighlightRanges;
}

export interface CouponSuggestion {
  kind: "coupon";
  slug: string;
  providerName: string;
  title: string;
  hasCode: boolean;
  highlight: HighlightRanges;
}

export interface SuggestResponse {
  query: string;
  providers: ProviderSuggestion[];
  categories: CategorySuggestion[];
  coupons: CouponSuggestion[];
  /** Total coupons the full results page would show for this query. */
  totalCoupons: number;
}

export type SortKey = "relevance" | "popular" | "newest" | "ending" | "discount";
export type TypeFilter = "all" | "code" | "deal";
export type MinDiscount = 0 | 10 | 25 | 50;

export interface SearchParamsState {
  q: string;
  type: TypeFilter;
  category: string;
  provider: string;
  min: MinDiscount;
  verified: boolean;
  sort: SortKey;
  page: number;
}

export interface FacetCount<T extends string | number> {
  value: T;
  label: string;
  count: number;
}

export interface SearchResponse {
  params: SearchParamsState;
  providers: ProviderSuggestion[];
  coupons: CouponView[];
  total: number;
  page: number;
  totalPages: number;
  pageSize: number;
  facets: {
    type: FacetCount<TypeFilter>[];
    category: FacetCount<string>[];
    provider: FacetCount<string>[];
    min: FacetCount<MinDiscount>[];
    verifiedCount: number;
  };
  /** Provider names close to a misspelt query, offered when nothing matched. */
  didYouMean: string[];
}
