import type { NextRequest } from "next/server";
import { recordClick } from "@/src/lib/catalog/repository";

/**
 * GET /go/:id. Counts the click and sends the visitor to the coupon's affiliate link
 * (or the provider's). Only http(s) targets are followed; the database enforces that too.
 */
export async function GET(request: NextRequest, { params }: RouteContext<"/go/[id]">) {
  const { id } = await params;
  if (!/^[a-z0-9]{10,40}$/i.test(id)) return notFound(request);

  let target: string | null = null;
  try {
    target = await recordClick(id);
  } catch (error) {
    console.error("click redirect failed", error);
    return new Response("This link isn’t working right now. Go back and try again.", { status: 503 });
  }
  if (!target || !/^https?:\/\//i.test(target)) return notFound(request);

  return new Response(null, {
    status: 302,
    headers: {
      Location: target,
      "Cache-Control": "no-store",
      "Referrer-Policy": "strict-origin-when-cross-origin",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}

function notFound(request: NextRequest) {
  return Response.redirect(new URL("/search", request.url), 302);
}
