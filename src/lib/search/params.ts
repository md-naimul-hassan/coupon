import type { MinDiscount, SearchParamsState, SortKey, TypeFilter } from "./types";

/** Shared by server pages, route handlers and client components. */

export const MAX_QUERY_LENGTH = 80;
export const PAGE_SIZE = 12;

export const SORT_OPTIONS: Array<{ value: SortKey; label: string }> = [
  { value: "relevance", label: "Best match" },
  { value: "popular", label: "Most used" },
  { value: "discount", label: "Biggest discount" },
  { value: "ending", label: "Ending soon" },
  { value: "newest", label: "Newest" },
];

export const TYPE_OPTIONS: Array<{ value: TypeFilter; label: string }> = [
  { value: "all", label: "Codes and deals" },
  { value: "code", label: "Codes only" },
  { value: "deal", label: "Deals only" },
];

export const MIN_OPTIONS: Array<{ value: MinDiscount; label: string }> = [
  { value: 0, label: "Any discount" },
  { value: 10, label: "10% or more" },
  { value: 25, label: "25% or more" },
  { value: 50, label: "50% or more" },
];

type RawParams = Record<string, string | string[] | undefined> | URLSearchParams;

function pick(raw: RawParams, key: string): string | undefined {
  if (raw instanceof URLSearchParams) return raw.get(key) ?? undefined;
  const v = raw[key];
  return Array.isArray(v) ? v[0] : v;
}

export function cleanQuery(input: string | undefined | null): string {
  return (input ?? "").replace(/\s+/g, " ").trim().slice(0, MAX_QUERY_LENGTH);
}

const cleanSlug = (v: string | undefined) => (v ?? "").toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 80);

/**
 * Parse untrusted URL params into a valid state. Unknown values fall back to defaults.
 * `fixed` pins values that come from the route (a category page pins its category).
 */
export function parseSearchParams(raw: RawParams, fixed: Partial<SearchParamsState> = {}): SearchParamsState {
  const q = cleanQuery(pick(raw, "q"));
  const typeRaw = pick(raw, "type");
  const type = TYPE_OPTIONS.some((o) => o.value === typeRaw) ? (typeRaw as TypeFilter) : "all";
  const minRaw = Number(pick(raw, "min"));
  const min = MIN_OPTIONS.some((o) => o.value === minRaw) ? (minRaw as MinDiscount) : 0;
  const sortRaw = pick(raw, "sort");
  const defaultSort: SortKey = q ? "relevance" : "popular";
  let sort = SORT_OPTIONS.some((o) => o.value === sortRaw) ? (sortRaw as SortKey) : defaultSort;
  // "Best match" means nothing without a query.
  if (!q && sort === "relevance") sort = "popular";
  const pageRaw = Number.parseInt(pick(raw, "page") ?? "", 10);
  const page = Number.isFinite(pageRaw) && pageRaw > 0 ? Math.min(pageRaw, 999) : 1;
  const verified = pick(raw, "verified") === "1";
  return {
    q,
    type,
    category: cleanSlug(pick(raw, "category")),
    provider: cleanSlug(pick(raw, "provider")),
    min,
    verified,
    sort,
    page,
    ...fixed,
  };
}

/**
 * Build a listing URL, omitting defaults. Changing any filter resets the page.
 * `base` is "/search" or a category page such as "/coupons/hosting" (which omits ?category).
 */
export function listingHref(base: string, state: SearchParamsState, patch: Partial<SearchParamsState> = {}): string {
  const next = { ...state, ...patch };
  if (!("page" in patch)) next.page = 1;
  const p = new URLSearchParams();
  if (next.q) p.set("q", next.q);
  if (next.category && base === "/search") p.set("category", next.category);
  if (next.provider) p.set("provider", next.provider);
  if (next.type !== "all") p.set("type", next.type);
  if (next.min) p.set("min", String(next.min));
  if (next.verified) p.set("verified", "1");
  const defaultSort = next.q ? "relevance" : "popular";
  if (next.sort !== defaultSort && !(next.sort === "relevance" && !next.q)) p.set("sort", next.sort);
  if (next.page > 1) p.set("page", String(next.page));
  const qs = p.toString();
  return qs ? `${base}?${qs}` : base;
}

export function searchHref(state: SearchParamsState, patch: Partial<SearchParamsState> = {}): string {
  return listingHref("/search", state, patch);
}

/** Filters a visitor chose (a category pinned by the route doesn't count). */
export function activeFilterCount(state: SearchParamsState, base = "/search"): number {
  return (
    (state.type !== "all" ? 1 : 0) +
    (state.category && base === "/search" ? 1 : 0) +
    (state.provider ? 1 : 0) +
    (state.min ? 1 : 0) +
    (state.verified ? 1 : 0)
  );
}
