import "server-only";
import type { Prisma } from "@/src/generated/prisma/client";
import { requireUser } from "@/src/lib/auth/dal";
import { couponInclude, fromPrisma, todayIso, toIsoDate } from "@/src/lib/catalog/map";
import { prisma } from "@/src/lib/db";

/**
 * Admin reads. Never cached: editors must see their own writes immediately.
 * Each function checks the session itself, so a page can't forget to.
 */

const today = () => new Date(`${todayIso()}T00:00:00Z`);
const inDays = (n: number) => new Date(today().getTime() + n * 86_400_000);

export async function getDashboard() {
  await requireUser();
  const live: Prisma.CouponWhereInput = { status: "ACTIVE", OR: [{ expirationDate: null }, { expirationDate: { gte: today() } }] };
  const [byStatus, liveCount, pastDue, endingSoon, verified, featured, trending, clicks, providers, categories, top, recent, perCategory] =
    await Promise.all([
      prisma.coupon.groupBy({ by: ["status"], _count: { _all: true } }),
      prisma.coupon.count({ where: live }),
      prisma.coupon.count({ where: { status: "ACTIVE", expirationDate: { lt: today() } } }),
      prisma.coupon.findMany({
        where: { status: "ACTIVE", expirationDate: { gte: today(), lte: inDays(7) } },
        include: couponInclude,
        orderBy: { expirationDate: "asc" },
        take: 6,
      }),
      prisma.coupon.count({ where: { ...live, isVerified: true } }),
      prisma.coupon.count({ where: { ...live, isFeatured: true } }),
      prisma.coupon.count({ where: { ...live, isTrending: true } }),
      prisma.coupon.aggregate({ _sum: { clicks: true } }),
      prisma.provider.count(),
      prisma.category.count(),
      prisma.coupon.findMany({ include: couponInclude, orderBy: { clicks: "desc" }, take: 5 }),
      prisma.coupon.findMany({ include: couponInclude, orderBy: { updatedAt: "desc" }, take: 5 }),
      prisma.category.findMany({
        orderBy: { sortOrder: "asc" },
        select: { id: true, name: true, _count: { select: { coupons: { where: live } } } },
      }),
    ]);
  const status = Object.fromEntries(byStatus.map((s) => [s.status, s._count._all])) as Record<string, number>;
  const total = (status.ACTIVE ?? 0) + (status.INACTIVE ?? 0) + (status.EXPIRED ?? 0);
  return {
    total,
    live: liveCount,
    inactive: status.INACTIVE ?? 0,
    expired: (status.EXPIRED ?? 0) + pastDue,
    pastDue,
    verified,
    featured,
    trending,
    clicks: clicks._sum.clicks ?? 0,
    providers,
    categories,
    endingSoon: endingSoon.map(fromPrisma),
    top: top.map(fromPrisma),
    recent: recent.map((c) => ({ ...fromPrisma(c), updatedAt: c.updatedAt.toISOString(), status: c.status })),
    perCategory: perCategory.map((c) => ({ id: c.id, name: c.name, live: c._count.coupons })),
  };
}

export const ADMIN_PAGE_SIZE = 20;

export type AdminCouponFilters = {
  q: string;
  status: "all" | "live" | "active" | "inactive" | "expired" | "pastdue";
  category: string;
  provider: string;
  flag: "" | "verified" | "unverified" | "featured" | "trending";
  sort: "updated" | "expiry" | "clicks" | "created";
  page: number;
};

type Raw = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export function parseAdminCouponFilters(raw: Raw): AdminCouponFilters {
  const pick = <T extends string>(v: string, allowed: readonly T[], fallback: T) => (allowed.includes(v as T) ? (v as T) : fallback);
  const page = Number.parseInt(one(raw.page), 10);
  return {
    q: one(raw.q).trim().slice(0, 80),
    status: pick(one(raw.status), ["all", "live", "active", "inactive", "expired", "pastdue"] as const, "all"),
    category: one(raw.category).replace(/[^a-z0-9]/gi, "").slice(0, 40),
    provider: one(raw.provider).replace(/[^a-z0-9]/gi, "").slice(0, 40),
    flag: pick(one(raw.flag), ["", "verified", "unverified", "featured", "trending"] as const, ""),
    sort: pick(one(raw.sort), ["updated", "expiry", "clicks", "created"] as const, "updated"),
    page: Number.isFinite(page) && page > 0 ? Math.min(page, 9999) : 1,
  };
}

export async function listCoupons(f: AdminCouponFilters) {
  await requireUser();
  const and: Prisma.CouponWhereInput[] = [];
  if (f.q) {
    const contains = { contains: f.q, mode: "insensitive" as const };
    and.push({ OR: [{ title: contains }, { couponCode: contains }, { slug: contains }, { provider: { name: contains } }] });
  }
  switch (f.status) {
    case "live":
      and.push({ status: "ACTIVE", OR: [{ expirationDate: null }, { expirationDate: { gte: today() } }] });
      break;
    case "active":
      and.push({ status: "ACTIVE" });
      break;
    case "inactive":
      and.push({ status: "INACTIVE" });
      break;
    case "expired":
      and.push({ OR: [{ status: "EXPIRED" }, { status: "ACTIVE", expirationDate: { lt: today() } }] });
      break;
    case "pastdue":
      and.push({ status: "ACTIVE", expirationDate: { lt: today() } });
      break;
  }
  if (f.category) and.push({ categoryId: f.category });
  if (f.provider) and.push({ providerId: f.provider });
  if (f.flag === "verified") and.push({ isVerified: true });
  if (f.flag === "unverified") and.push({ isVerified: false });
  if (f.flag === "featured") and.push({ isFeatured: true });
  if (f.flag === "trending") and.push({ isTrending: true });

  const where: Prisma.CouponWhereInput = { AND: and };
  const orderBy: Prisma.CouponOrderByWithRelationInput[] = {
    updated: [{ updatedAt: "desc" as const }],
    created: [{ createdAt: "desc" as const }],
    clicks: [{ clicks: "desc" as const }],
    expiry: [{ expirationDate: { sort: "asc" as const, nulls: "last" as const } }],
  }[f.sort];

  const total = await prisma.coupon.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / ADMIN_PAGE_SIZE));
  const page = Math.min(f.page, totalPages);
  const rows = await prisma.coupon.findMany({
    where,
    include: couponInclude,
    orderBy: [...orderBy, { id: "asc" }],
    skip: (page - 1) * ADMIN_PAGE_SIZE,
    take: ADMIN_PAGE_SIZE,
  });
  return {
    total,
    page,
    totalPages,
    rows: rows.map((c) => ({ ...fromPrisma(c), status: c.status, updatedAt: c.updatedAt.toISOString() })),
  };
}

export async function getFormOptions() {
  await requireUser();
  const [categories, providers] = await Promise.all([
    prisma.category.findMany({ select: { id: true, name: true }, orderBy: { sortOrder: "asc" } }),
    prisma.provider.findMany({
      select: { id: true, name: true, isActive: true, categories: { select: { id: true } } },
      orderBy: { name: "asc" },
    }),
  ]);
  return { categories, providers: providers.map((p) => ({ ...p, categoryIds: p.categories.map((c) => c.id) })) };
}

/** A coupon as form values (strings), for the edit page. */
export async function getCouponForm(id: string) {
  await requireUser();
  const c = await prisma.coupon.findUnique({ where: { id }, include: couponInclude });
  if (!c) return null;
  return {
    meta: { id: c.id, slug: c.slug, clicks: c.clicks, createdAt: c.createdAt.toISOString(), updatedAt: c.updatedAt.toISOString(), state: fromPrisma(c).state },
    values: {
      title: c.title,
      slug: c.slug,
      description: c.description,
      couponCode: c.couponCode ?? "",
      discountType: c.discountType,
      discountValue: c.discountValue?.toString() ?? "",
      billingPeriod: c.billingPeriod ?? "",
      freebie: c.freebie ?? "",
      terms: c.terms,
      categoryId: c.categoryId,
      providerId: c.providerId,
      affiliateUrl: c.affiliateUrl ?? "",
      expirationDate: toIsoDate(c.expirationDate) ?? "",
      status: c.status,
      isVerified: c.isVerified ? "on" : "",
      isFeatured: c.isFeatured ? "on" : "",
      isTrending: c.isTrending ? "on" : "",
    } as Record<string, string>,
  };
}

export async function listProviders(q: string) {
  await requireUser();
  const contains = { contains: q, mode: "insensitive" as const };
  const rows = await prisma.provider.findMany({
    where: q ? { OR: [{ name: contains }, { slug: contains }, { websiteUrl: contains }] } : undefined,
    orderBy: [{ popularity: "desc" }, { name: "asc" }],
    include: {
      categories: { select: { name: true }, orderBy: { sortOrder: "asc" } },
      _count: { select: { coupons: true } },
    },
  });
  const live = await prisma.coupon.groupBy({
    by: ["providerId"],
    where: { status: "ACTIVE", OR: [{ expirationDate: null }, { expirationDate: { gte: today() } }] },
    _count: { _all: true },
  });
  const liveBy = new Map(live.map((l) => [l.providerId, l._count._all]));
  return rows.map((p) => ({
    id: p.id,
    slug: p.slug,
    name: p.name,
    hue: p.hue,
    logoUrl: p.logoUrl,
    websiteUrl: p.websiteUrl,
    isActive: p.isActive,
    popularity: p.popularity,
    categories: p.categories.map((c) => c.name),
    couponCount: p._count.coupons,
    liveCount: liveBy.get(p.id) ?? 0,
  }));
}

export async function getProviderForm(id: string) {
  await requireUser();
  const p = await prisma.provider.findUnique({
    where: { id },
    include: { categories: { select: { id: true } }, _count: { select: { coupons: true } } },
  });
  if (!p) return null;
  return {
    meta: { id: p.id, slug: p.slug, name: p.name, couponCount: p._count.coupons },
    values: {
      name: p.name,
      slug: p.slug,
      aliases: p.aliases.join(", "),
      description: p.description,
      websiteUrl: p.websiteUrl,
      affiliateUrl: p.affiliateUrl ?? "",
      logoUrl: p.logoUrl ?? "",
      hue: String(p.hue),
      popularity: String(p.popularity),
      isActive: p.isActive ? "on" : "",
      categoryIds: p.categories.map((c) => c.id),
    } as Record<string, string | string[]>,
  };
}

export async function listCategories() {
  await requireUser();
  const rows = await prisma.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: { _count: { select: { coupons: true, providers: true } } },
  });
  return rows.map((c) => ({
    id: c.id,
    slug: c.slug,
    name: c.name,
    headline: c.headline,
    sortOrder: c.sortOrder,
    couponCount: c._count.coupons,
    providerCount: c._count.providers,
  }));
}

export async function getCategoryForm(id: string) {
  await requireUser();
  const c = await prisma.category.findUnique({ where: { id }, include: { _count: { select: { coupons: true } } } });
  if (!c) return null;
  return {
    meta: { id: c.id, slug: c.slug, name: c.name, couponCount: c._count.coupons },
    values: { name: c.name, slug: c.slug, headline: c.headline, description: c.description, sortOrder: String(c.sortOrder) } as Record<string, string>,
  };
}
