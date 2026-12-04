import type { NextRequest } from "next/server";
import { cleanQuery } from "@/src/lib/search/params";
import { getSuggestions } from "@/src/lib/search/queries";

/**
 * GET /api/search/suggest?q=nimb
 * Grouped autocomplete for the search combobox. An empty q returns popular stores.
 */
export async function GET(request: NextRequest) {
  const q = cleanQuery(request.nextUrl.searchParams.get("q"));
  try {
    const data = await getSuggestions(q);
    return Response.json(data, {
      headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=300" },
    });
  } catch (error) {
    console.error("suggest failed", error);
    return Response.json({ error: "Suggestions are unavailable right now." }, { status: 500 });
  }
}
