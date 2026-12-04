import { connection } from "next/server";
import { prisma } from "@/src/lib/db";

/**
 * GET /api/health
 * Used by the Docker health check: 200 when the server is up and the database answers,
 * 503 when the database cannot be reached. Never cached.
 */
export async function GET() {
  await connection(); // run on every request, never prerendered
  try {
    await prisma.$queryRaw`SELECT 1`;
    return Response.json({ status: "ok" }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ status: "error", database: "unreachable" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
