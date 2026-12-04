import { cacheLife, cacheTag } from "next/cache";
import { search, suggest } from "./repository";
import type { SearchParamsState } from "./types";

/**
 * Cached search entry points used by pages and route handlers.
 * Arguments are plain serialisable values, so each distinct query is cached separately.
 */

export async function getSuggestions(q: string) {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalog");
  return suggest(q);
}

export async function getSearchResults(params: SearchParamsState) {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalog");
  return search(params);
}
