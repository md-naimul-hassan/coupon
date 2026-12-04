import type { MetadataRoute } from "next";
import { getSlugs } from "@/src/lib/catalog/queries";
import { site } from "@/src/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { categories, providers, coupons } = await getSlugs();
  const url = (path: string) => `${site.url}${path}`;
  return [
    { url: url("/"), changeFrequency: "daily", priority: 1 },
    { url: url("/providers"), changeFrequency: "weekly", priority: 0.6 },
    ...categories.map((c) => ({ url: url(`/coupons/${c.slug}`), lastModified: c.updatedAt, changeFrequency: "daily" as const, priority: 0.9 })),
    ...providers.map((p) => ({ url: url(`/providers/${p.slug}`), lastModified: p.updatedAt, changeFrequency: "daily" as const, priority: 0.8 })),
    ...coupons.map((c) => ({ url: url(`/coupon/${c.slug}`), lastModified: c.updatedAt, changeFrequency: "weekly" as const, priority: 0.5 })),
  ];
}
