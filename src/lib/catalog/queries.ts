import { cacheLife, cacheTag } from "next/cache";
import { getCategory, getCoupon, getHomeData, getProvider, listCategorySummaries, listProviderSummaries, listSlugs } from "./repository";

/**
 * Cached entry points for public pages. Every admin write calls updateTag("catalog"),
 * so edits show up on the next request; cacheLife only bounds how stale "today" can get.
 */

export async function getHome() {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");
  return getHomeData();
}

export async function getCategories() {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");
  return listCategorySummaries();
}

export async function getCategoryPage(slug: string) {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");
  return getCategory(slug);
}

export async function getProviderPage(slug: string) {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog", `provider:${slug}`);
  return getProvider(slug);
}

export async function getProviders() {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");
  return listProviderSummaries();
}

export async function getCouponPage(slug: string) {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");
  return getCoupon(slug);
}

export async function getSlugs() {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");
  return listSlugs();
}
