import "server-only";
import { Prisma } from "@/src/generated/prisma/client";
import { fromSql, type CouponSqlRow } from "@/src/lib/catalog/map";
import { prisma } from "@/src/lib/db";
import { PAGE_SIZE } from "./params";
import { highlightRanges, tokenize } from "./text";
import type {
  CategorySuggestion,
  CouponSuggestion,
  FacetCount,
  MinDiscount,
  ProviderSuggestion,
  SearchParamsState,
  SearchResponse,
  SortKey,
  SuggestResponse,
  TypeFilter,
} from "./types";

/*
 * Postgres-backed search. Ranking runs in SQL through search_token_score()
 * (prisma/migrations/*_search_functions); every query word must match somewhere.
 * Only live coupons are returned: status ACTIVE, not past their end date, from an active provider.
 */

const sql = Prisma.sql;

/* ---------- SQL fragments ---------- */

const live = sql`(c.status = 'ACTIVE' AND (c.expiration_date IS NULL OR c.expiration_date >= CURRENT_DATE) AND p.is_active)`;

/** Best score of a token against any single alias (aliases are stored "|"-separated). */
const aliasScore = (t: Prisma.Sql) =>
  sql`(SELECT COALESCE(MAX(search_token_score(${t}, a)), 0) FROM unnest(string_to_array(p.search_aliases, '|')) AS a)`;

/** Per-provider score: sum over tokens of the best field score, with a count of tokens that missed. */
function providerScoreLateral(tokens: string[]) {
  return sql`CROSS JOIN LATERAL (
    SELECT COALESCE(SUM(sc), 0) AS total, COUNT(*) FILTER (WHERE sc = 0) AS misses
    FROM (
      SELECT GREATEST(search_token_score(t, p.search_name), ${aliasScore(sql`t`)}) AS sc
      FROM unnest(${tokens}::text[]) AS t
    ) x
  ) ts`;
}

/** Bonus when the whole query is exactly the provider name or one of its aliases. */
const exactBonus = (joined: string) =>
  sql`CASE WHEN p.search_name = ${joined} OR ${joined} = ANY(string_to_array(p.search_aliases, '|')) THEN 50 ELSE 0 END`;

const couponColumns = sql`c.id, c.slug, c.title, c.description, c.coupon_code, c.discount_type, c.discount_value,
  c.billing_period, c.freebie, c.terms, c.expiration_date, c.is_verified, c.verified_at,
  c.is_featured, c.is_trending, c.status, c.clicks, c.created_at, c.discount_weight, c.discount_percent,
  p.slug AS provider_slug, p.name AS provider_name, p.hue AS provider_hue, p.logo_url AS provider_logo,
  cat.slug AS category_slug, cat.name AS category_name`;

/** Matched live coupons with a relevance score and whether the title (or code) itself matched. */
function matchedCouponsCte(tokens: string[]) {
  if (!tokens.length) {
    return sql`SELECT ${couponColumns}, 1::real AS score, false AS title_hit
      FROM coupons c
      JOIN providers p ON p.id = c.provider_id
      JOIN categories cat ON cat.id = c.category_id
      WHERE ${live}`;
  }
  return sql`SELECT ${couponColumns}, ts.total AS score, ts.title_hit
    FROM coupons c
    JOIN providers p ON p.id = c.provider_id
    JOIN categories cat ON cat.id = c.category_id
    CROSS JOIN LATERAL (
      SELECT COALESCE(SUM(sc), 0)::real AS total,
             COUNT(*) FILTER (WHERE sc = 0) AS misses,
             COALESCE(bool_or(tsc >= 35), false) AS title_hit
      FROM (
        SELECT GREATEST(
                 search_token_score(t, p.search_name),
                 ${aliasScore(sql`t`)},
                 search_token_score(t, c.search_title),
                 search_token_score(t, c.search_code),
                 search_token_score(t, cat.search_name) * 0.6,
                 search_token_score(t, c.search_description) * 0.4
               ) AS sc,
               GREATEST(search_token_score(t, c.search_title), search_token_score(t, c.search_code)) AS tsc
        FROM unnest(${tokens}::text[]) AS t
      ) x
    ) ts
    WHERE ts.misses = 0 AND ${live}`;
}

const liveCouponCount = sql`(SELECT COUNT(*)::int FROM coupons c WHERE c.provider_id = p.id
  AND c.status = 'ACTIVE' AND (c.expiration_date IS NULL OR c.expiration_date >= CURRENT_DATE))`;

const providerCategoryNames = sql`(SELECT COALESCE(string_agg(cat.name, ', ' ORDER BY cat.sort_order), '')
  FROM "_ProviderCategories" pc JOIN categories cat ON cat.id = pc."A" WHERE pc."B" = p.id)`;

/* ---------- providers ---------- */

type ProviderSqlRow = {
  slug: string;
  name: string;
  hue: number;
  logo_url: string | null;
  category_names: string;
  coupon_count: number;
};

function toProviderSuggestion(r: ProviderSqlRow, query: string): ProviderSuggestion {
  return {
    kind: "provider",
    slug: r.slug,
    name: r.name,
    categoryNames: r.category_names,
    couponCount: Number(r.coupon_count),
    hue: r.hue,
    logoUrl: r.logo_url,
    highlight: highlightRanges(r.name, query),
  };
}

async function rankProviders(tokens: string[], limit: number, category?: string) {
  const joined = tokens.join(" ");
  const inCategory = category
    ? sql`AND EXISTS (SELECT 1 FROM "_ProviderCategories" pc JOIN categories cat ON cat.id = pc."A"
        WHERE pc."B" = p.id AND cat.slug = ${category})`
    : Prisma.empty;
  return prisma.$queryRaw<ProviderSqlRow[]>`
    SELECT p.slug, p.name, p.hue, p.logo_url, ${providerCategoryNames} AS category_names,
           ${liveCouponCount} AS coupon_count, ts.total + ${exactBonus(joined)} AS score
    FROM providers p
    ${providerScoreLateral(tokens)}
    WHERE ts.misses = 0 AND p.is_active ${inCategory}
    ORDER BY score DESC, p.popularity DESC
    LIMIT ${limit}`;
}

async function popularProviders(limit: number) {
  return prisma.$queryRaw<ProviderSqlRow[]>`
    SELECT p.slug, p.name, p.hue, p.logo_url, ${providerCategoryNames} AS category_names, ${liveCouponCount} AS coupon_count
    FROM providers p
    WHERE p.is_active
    ORDER BY p.popularity DESC, p.name
    LIMIT ${limit}`;
}

/* ---------- autocomplete ---------- */

const SUGGEST_ROWS = 10;
const PREFERRED = { providers: 5, categories: 2, coupons: 3 };

type MatchedRow = CouponSqlRow & { title_hit: boolean; total: number };

export async function suggest(rawQuery: string): Promise<SuggestResponse> {
  const query = rawQuery.trim();
  const tokens = tokenize(query);

  if (!tokens.length) {
    const [popular, [{ total }]] = await Promise.all([
      popularProviders(6),
      prisma.$queryRaw<{ total: number }[]>`
        SELECT COUNT(*)::int AS total FROM coupons c JOIN providers p ON p.id = c.provider_id WHERE ${live}`,
    ]);
    return {
      query: "",
      providers: popular.map((r) => toProviderSuggestion(r, "")),
      categories: [],
      coupons: [],
      totalCoupons: total,
    };
  }

  const [rankedProviders, rankedCats, couponRows] = await Promise.all([
    rankProviders(tokens, SUGGEST_ROWS),
    prisma.$queryRaw<{ slug: string; name: string; coupon_count: number }[]>`
      SELECT cat.slug, cat.name,
             (SELECT COUNT(*)::int FROM coupons c JOIN providers p ON p.id = c.provider_id
               WHERE c.category_id = cat.id AND ${live}) AS coupon_count
      FROM categories cat
      CROSS JOIN LATERAL (
        SELECT COALESCE(SUM(sc), 0) AS total, COUNT(*) FILTER (WHERE sc = 0) AS misses
        FROM (SELECT search_token_score(t, cat.search_name) AS sc FROM unnest(${tokens}::text[]) AS t) x
      ) ts
      WHERE ts.misses = 0
      ORDER BY ts.total DESC
      LIMIT ${PREFERRED.categories}`,
    // Title matches first; the window count gives the full match total in the same query.
    prisma.$queryRaw<MatchedRow[]>`
      WITH m AS (${matchedCouponsCte(tokens)})
      SELECT m.*, COUNT(*) OVER ()::int AS total FROM m
      ORDER BY m.title_hit DESC, m.score DESC, m.clicks DESC
      LIMIT ${SUGGEST_ROWS}`,
  ]);

  // Only suggest coupons whose own title or code matched; provider-name matches are covered by provider rows.
  const couponPool = couponRows.filter((r) => r.title_hit);

  // Fixed row budget; spare rows go to providers, then coupons.
  let budget = SUGGEST_ROWS;
  let p = rankedProviders.slice(0, PREFERRED.providers);
  const c = rankedCats.slice(0, PREFERRED.categories);
  let o = couponPool.slice(0, PREFERRED.coupons);
  budget -= p.length + c.length + o.length;
  if (budget > 0) {
    const extra = rankedProviders.slice(p.length, p.length + budget);
    p = p.concat(extra);
    budget -= extra.length;
    o = o.concat(couponPool.slice(o.length, o.length + budget));
  }

  return {
    query,
    providers: p.map((r) => toProviderSuggestion(r, query)),
    categories: c.map(
      (r): CategorySuggestion => ({
        kind: "category",
        slug: r.slug,
        name: r.name,
        couponCount: Number(r.coupon_count),
        highlight: highlightRanges(r.name, query),
      }),
    ),
    coupons: o.map(
      (r): CouponSuggestion => ({
        kind: "coupon",
        slug: r.slug,
        providerName: r.provider_name,
        title: r.title,
        hasCode: Boolean(r.coupon_code),
        highlight: highlightRanges(r.title, query),
      }),
    ),
    totalCoupons: couponRows[0]?.total ?? 0,
  };
}

/* ---------- results and category pages ---------- */

const ORDER_BY: Record<SortKey, Prisma.Sql> = {
  relevance: sql`score DESC, is_verified DESC, clicks DESC, id`,
  popular: sql`is_featured DESC, clicks DESC, id`,
  newest: sql`created_at DESC, id`,
  ending: sql`expiration_date ASC NULLS LAST, clicks DESC, id`,
  discount: sql`discount_weight DESC, clicks DESC, id`,
};

type FacetSqlRow = {
  facets: {
    type_all: number;
    type_code: number;
    type_deal: number;
    min_0: number;
    min_10: number;
    min_25: number;
    min_50: number;
    verified_count: number;
    total: number;
  };
  cats: Array<{ category_slug: string; category_name: string; n: number }>;
  provs: Array<{ provider_slug: string; provider_name: string; n: number }>;
  page: CouponSqlRow[];
};

async function runSearchQuery(params: SearchParamsState, category: string, tokens: string[], page: number) {
  const okType =
    params.type === "code" ? sql`coupon_code IS NOT NULL` : params.type === "deal" ? sql`coupon_code IS NULL` : sql`true`;
  const okCat = category ? sql`category_slug = ${category}` : sql`true`;
  const okProv = params.provider ? sql`provider_slug = ${params.provider}` : sql`true`;
  const okMin = params.min ? sql`discount_percent >= ${params.min}` : sql`true`;
  const okVer = params.verified ? sql`is_verified` : sql`true`;
  const order = ORDER_BY[params.sort];

  // One round trip: the matched set is computed once and reused for every facet count and the page.
  const [row] = await prisma.$queryRaw<FacetSqlRow[]>`
    WITH m AS (${matchedCouponsCte(tokens)}),
    f AS (
      SELECT m.*, (${okType}) AS ok_type, (${okCat}) AS ok_cat, (${okProv}) AS ok_prov,
             (${okMin}) AS ok_min, (${okVer}) AS ok_ver
      FROM m
    ),
    facets AS (
      SELECT
        COUNT(*) FILTER (WHERE ok_cat AND ok_prov AND ok_min AND ok_ver)::int AS type_all,
        COUNT(*) FILTER (WHERE ok_cat AND ok_prov AND ok_min AND ok_ver AND coupon_code IS NOT NULL)::int AS type_code,
        COUNT(*) FILTER (WHERE ok_cat AND ok_prov AND ok_min AND ok_ver AND coupon_code IS NULL)::int AS type_deal,
        COUNT(*) FILTER (WHERE ok_type AND ok_cat AND ok_prov AND ok_ver)::int AS min_0,
        COUNT(*) FILTER (WHERE ok_type AND ok_cat AND ok_prov AND ok_ver AND discount_percent >= 10)::int AS min_10,
        COUNT(*) FILTER (WHERE ok_type AND ok_cat AND ok_prov AND ok_ver AND discount_percent >= 25)::int AS min_25,
        COUNT(*) FILTER (WHERE ok_type AND ok_cat AND ok_prov AND ok_ver AND discount_percent >= 50)::int AS min_50,
        COUNT(*) FILTER (WHERE ok_type AND ok_cat AND ok_prov AND ok_min AND is_verified)::int AS verified_count,
        COUNT(*) FILTER (WHERE ok_type AND ok_cat AND ok_prov AND ok_min AND ok_ver)::int AS total
      FROM f
    ),
    cats AS (
      SELECT category_slug, category_name, COUNT(*)::int AS n FROM f
      WHERE ok_type AND ok_prov AND ok_min AND ok_ver GROUP BY category_slug, category_name
    ),
    provs AS (
      SELECT provider_slug, provider_name, COUNT(*)::int AS n FROM f
      WHERE ok_type AND ok_cat AND ok_min AND ok_ver GROUP BY provider_slug, provider_name
      ORDER BY n DESC, provider_name LIMIT 15
    ),
    pg AS (
      SELECT *, row_number() OVER (ORDER BY ${order}) AS ord
      FROM f WHERE ok_type AND ok_cat AND ok_prov AND ok_min AND ok_ver
      ORDER BY ${order}
      LIMIT ${PAGE_SIZE} OFFSET ${(page - 1) * PAGE_SIZE}
    )
    SELECT
      (SELECT row_to_json(facets) FROM facets) AS facets,
      (SELECT COALESCE(json_agg(cats ORDER BY category_name), '[]'::json) FROM cats) AS cats,
      (SELECT COALESCE(json_agg(provs ORDER BY n DESC, provider_name), '[]'::json) FROM provs) AS provs,
      (SELECT COALESCE(json_agg(pg ORDER BY ord), '[]'::json) FROM pg) AS page`;
  return row;
}

export async function search(params: SearchParamsState): Promise<SearchResponse> {
  const tokens = tokenize(params.q);
  const categoryList = await prisma.category.findMany({ select: { slug: true, name: true }, orderBy: { sortOrder: "asc" } });
  const category = categoryList.some((c) => c.slug === params.category) ? params.category : "";

  const [first, matchedProviders] = await Promise.all([
    runSearchQuery(params, category, tokens, params.page),
    tokens.length ? rankProviders(tokens, 6, category || undefined) : Promise.resolve([]),
  ]);

  const total = first.facets.total;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(params.page, totalPages);
  // A page past the end is clamped to the last page.
  const result = page === params.page ? first : await runSearchQuery(params, category, tokens, page);

  const catCounts = new Map(result.cats.map((c) => [c.category_slug, c.n]));
  const f = result.facets;
  const typeFacet: FacetCount<TypeFilter>[] = [
    { value: "all", label: "Codes and deals", count: f.type_all },
    { value: "code", label: "Codes only", count: f.type_code },
    { value: "deal", label: "Deals only", count: f.type_deal },
  ];
  const minFacet: FacetCount<MinDiscount>[] = [
    { value: 0, label: "Any discount", count: f.min_0 },
    { value: 10, label: "10% or more", count: f.min_10 },
    { value: 25, label: "25% or more", count: f.min_25 },
    { value: 50, label: "50% or more", count: f.min_50 },
  ];
  const categoryFacet: FacetCount<string>[] = categoryList
    .map((c) => ({ value: c.slug, label: c.name, count: catCounts.get(c.slug) ?? 0 }))
    .filter((c) => c.count > 0 || c.value === category);
  const providerFacet: FacetCount<string>[] = result.provs.map((p) => ({
    value: p.provider_slug,
    label: p.provider_name,
    count: p.n,
  }));
  if (params.provider && !providerFacet.some((p) => p.value === params.provider)) {
    const chosen = await prisma.provider.findUnique({ where: { slug: params.provider }, select: { name: true } });
    if (chosen) providerFacet.unshift({ value: params.provider, label: chosen.name, count: 0 });
  }

  // "Did you mean": nearest provider names by edit distance, only when nothing matched at all.
  let didYouMean: string[] = [];
  if (tokens.length && total === 0 && matchedProviders.length === 0) {
    const q = tokens.join("");
    const rows = await prisma.$queryRaw<{ name: string }[]>`
      SELECT name FROM (
        SELECT p.name, p.popularity,
               (SELECT MIN(levenshtein_less_equal(${q}, left(cp, GREATEST(length(${q}), 3)), 3))
                FROM unnest(string_to_array(p.search_compact, ' ')) AS cp) AS d
        FROM providers p WHERE p.is_active
      ) x
      WHERE d <= 3
      ORDER BY d, popularity DESC
      LIMIT 3`;
    didYouMean = rows.map((r) => r.name);
  }

  return {
    params: { ...params, category, page },
    providers: matchedProviders.map((r) => toProviderSuggestion(r, params.q)),
    coupons: result.page.map(fromSql),
    total,
    page,
    totalPages,
    pageSize: PAGE_SIZE,
    facets: { type: typeFacet, category: categoryFacet, provider: providerFacet, min: minFacet, verifiedCount: f.verified_count },
    didYouMean,
  };
}

export { popularProviders, toProviderSuggestion };
