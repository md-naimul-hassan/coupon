import "server-only";
import type { Prisma } from "@/src/generated/prisma/client";
import { prisma } from "@/src/lib/db";
import { discountWeight } from "./derive";
import { couponInclude, fromPrisma, todayIso } from "./map";
import type { CategorySummary, CouponView, ProviderSummary } from "./types";

/** Read paths for public pages. Writes live in src/lib/admin. Cached wrappers are in ./queries.ts. */

function startOfTodayUtc() {
  return new Date(`${todayIso()}T00:00:00Z`);
}

/** Coupons a visitor can use right now. */
export function liveCouponWhere(): Prisma.CouponWhereInput {
  return {
    status: "ACTIVE",
    OR: [{ expirationDate: null }, { expirationDate: { gte: startOfTodayUtc() } }],
    provider: { isActive: true },
  };
}

/** Coupons shown as expired: marked expired, or active but past their end date. Never inactive ones. */
function expiredCouponWhere(): Prisma.CouponWhereInput {
  return {
    provider: { isActive: true },
    OR: [{ status: "EXPIRED" }, { status: "ACTIVE", expirationDate: { lt: startOfTodayUtc() } }],
  };
}

export async function listCategorySummaries(): Promise<CategorySummary[]> {
  const live = liveCouponWhere();
  const categories = await prisma.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: {
      _count: { select: { coupons: { where: live }, providers: { where: { isActive: true } } } },
    },
  });
  const best = await prisma.coupon.groupBy({
    by: ["categoryId"],
    where: { ...live, discountType: "PERCENTAGE" },
    _max: { discountPercent: true },
  });
  const bestBy = new Map(best.map((b) => [b.categoryId, b._max.discountPercent ?? 0]));
  return categories.map((c) => ({
    slug: c.slug,
    name: c.name,
    headline: c.headline,
    description: c.description,
    couponCount: c._count.coupons,
    providerCount: c._count.providers,
    bestPercent: bestBy.get(c.id) ?? 0,
  }));
}

export async function getHomeData() {
  const live = liveCouponWhere();
  const [featured, trending, endingSoon, providers, categories, topDeals] = await Promise.all([
    prisma.coupon.findMany({
      where: { ...live, isFeatured: true },
      include: couponInclude,
      orderBy: [{ isVerified: "desc" }, { clicks: "desc" }],
      take: 6,
    }),
    prisma.coupon.findMany({
      where: { ...live, isTrending: true },
      include: couponInclude,
      orderBy: [{ clicks: "desc" }],
      take: 8,
    }),
    prisma.coupon.findMany({
      where: { ...live, isVerified: true, expirationDate: { not: null, gte: startOfTodayUtc() } },
      include: couponInclude,
      orderBy: [{ expirationDate: "asc" }, { clicks: "desc" }],
      take: 4,
    }),
    listProviderSummaries(8),
    listCategorySummaries(),
    listTopDeals(),
  ]);
  return {
    featured: featured.map(fromPrisma),
    trending: trending.map(fromPrisma),
    endingSoon: endingSoon.map(fromPrisma),
    providers,
    categories,
    topDeals,
  };
}

/**
 * The strongest live coupon in each category, best first. Uses discountWeight, the shared
 * scale that lets "86% off" and "$0.99 first year" be compared. Feeds the homepage banner.
 */
async function listTopDeals() {
  const live = liveCouponWhere();
  const categories = await prisma.category.findMany({ select: { id: true }, orderBy: { sortOrder: "asc" } });
  const rows = await Promise.all(
    categories.map((c) =>
      prisma.coupon.findFirst({
        where: { ...live, categoryId: c.id },
        include: couponInclude,
        orderBy: [{ discountWeight: "desc" }, { isVerified: "desc" }, { clicks: "desc" }],
      }),
    ),
  );
  return rows
    .filter((r) => r !== null)
    .map(fromPrisma)
    .sort((x, y) => weightOf(y) - weightOf(x));
}

const weightOf = (c: CouponView) => discountWeight(c.discount.type, "value" in c.discount ? c.discount.value : null);

export async function listProviderSummaries(limit?: number, categorySlug?: string): Promise<ProviderSummary[]> {
  const live = liveCouponWhere();
  const rows = await prisma.provider.findMany({
    where: { isActive: true, ...(categorySlug ? { categories: { some: { slug: categorySlug } } } : {}) },
    orderBy: [{ popularity: "desc" }, { name: "asc" }],
    take: limit,
    select: {
      slug: true,
      name: true,
      hue: true,
      logoUrl: true,
      categories: { select: { name: true }, orderBy: { sortOrder: "asc" } },
      _count: { select: { coupons: { where: live } } },
    },
  });
  return rows.map((p) => ({
    slug: p.slug,
    name: p.name,
    hue: p.hue,
    logoUrl: p.logoUrl,
    couponCount: p._count.coupons,
    categoryNames: p.categories.map((c) => c.name),
  }));
}

export async function getCategory(slug: string) {
  const all = await listCategorySummaries();
  const category = all.find((c) => c.slug === slug);
  if (!category) return null;
  const providers = await listProviderSummaries(12, slug);
  return { category, providers, others: all.filter((c) => c.slug !== slug) };
}

export async function getProvider(slug: string) {
  const provider = await prisma.provider.findFirst({
    where: { slug, isActive: true },
    include: { categories: { select: { slug: true, name: true }, orderBy: { sortOrder: "asc" } } },
  });
  if (!provider) return null;

  const [live, expired, related] = await Promise.all([
    prisma.coupon.findMany({
      where: { ...liveCouponWhere(), providerId: provider.id },
      include: couponInclude,
      orderBy: [{ isFeatured: "desc" }, { isVerified: "desc" }, { clicks: "desc" }],
    }),
    prisma.coupon.findMany({
      where: { ...expiredCouponWhere(), providerId: provider.id },
      include: couponInclude,
      orderBy: [{ expirationDate: "desc" }, { updatedAt: "desc" }],
      take: 5,
    }),
    prisma.provider.findMany({
      where: {
        isActive: true,
        id: { not: provider.id },
        categories: { some: { slug: { in: provider.categories.map((c) => c.slug) } } },
      },
      orderBy: { popularity: "desc" },
      take: 5,
      select: { slug: true, name: true, hue: true, logoUrl: true, _count: { select: { coupons: { where: liveCouponWhere() } } } },
    }),
  ]);

  return {
    provider: {
      slug: provider.slug,
      name: provider.name,
      description: provider.description,
      websiteUrl: provider.websiteUrl,
      hue: provider.hue,
      logoUrl: provider.logoUrl,
      updatedAt: provider.updatedAt.toISOString(),
    },
    categories: provider.categories,
    coupons: live.map(fromPrisma),
    expired: expired.map(fromPrisma),
    related: related.map((r) => ({ slug: r.slug, name: r.name, hue: r.hue, logoUrl: r.logoUrl, couponCount: r._count.coupons })),
  };
}

/** A single coupon page. Expired coupons stay reachable (with a clear expired state); inactive ones don't. */
export async function getCoupon(slug: string) {
  const coupon = await prisma.coupon.findFirst({
    where: { slug, status: { in: ["ACTIVE", "EXPIRED"] }, provider: { isActive: true } },
    include: couponInclude,
  });
  if (!coupon) return null;
  const more = await prisma.coupon.findMany({
    where: { ...liveCouponWhere(), providerId: coupon.providerId, id: { not: coupon.id } },
    include: couponInclude,
    orderBy: [{ isVerified: "desc" }, { clicks: "desc" }],
    take: 4,
  });
  return { coupon: fromPrisma(coupon), more: more.map(fromPrisma) };
}

export async function listSlugs() {
  const [categories, providers, coupons] = await Promise.all([
    prisma.category.findMany({ select: { slug: true, updatedAt: true } }),
    prisma.provider.findMany({ where: { isActive: true }, select: { slug: true, updatedAt: true } }),
    prisma.coupon.findMany({ where: liveCouponWhere(), select: { slug: true, updatedAt: true } }),
  ]);
  const iso = (r: { slug: string; updatedAt: Date }) => ({ slug: r.slug, updatedAt: r.updatedAt.toISOString() });
  return { categories: categories.map(iso), providers: providers.map(iso), coupons: coupons.map(iso) };
}

/** Where "Get deal" sends a visitor. Counts the click. Returns null for unknown or inactive coupons. */
export async function recordClick(id: string): Promise<string | null> {
  const coupon = await prisma.coupon.findFirst({
    where: { id, status: { in: ["ACTIVE", "EXPIRED"] }, provider: { isActive: true } },
    select: { id: true, affiliateUrl: true, provider: { select: { affiliateUrl: true, websiteUrl: true } } },
  });
  if (!coupon) return null;
  await prisma.coupon.update({ where: { id: coupon.id }, data: { clicks: { increment: 1 } } });
  return coupon.affiliateUrl ?? coupon.provider.affiliateUrl ?? coupon.provider.websiteUrl;
}
