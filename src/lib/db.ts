import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/src/generated/prisma/client";

/**
 * One Prisma client (and pg pool) per server process. In development the module is
 * re-evaluated on every edit, so the client is kept on globalThis to avoid leaking pools.
 */
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

/**
 * In Docker, "localhost" is the container itself. When DATABASE_LOCALHOST_ALIAS is set
 * (the Dockerfile sets it to host.docker.internal), a localhost database address is
 * pointed at that host instead, so the same .env works on the machine and in Docker.
 */
function resolveConnectionString(connectionString: string) {
  const alias = process.env.DATABASE_LOCALHOST_ALIAS;
  if (!alias) return connectionString;
  const url = new URL(connectionString);
  if (url.hostname === "localhost" || url.hostname === "127.0.0.1") url.hostname = alias;
  return url.toString();
}

function createClient() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error("DATABASE_URL is not set. Copy .env.example to .env.");
  const adapter = new PrismaPg({
    connectionString: resolveConnectionString(databaseUrl),
    max: Number(process.env.DATABASE_POOL_MAX ?? 10),
    idleTimeoutMillis: 20_000,
    connectionTimeoutMillis: 10_000,
  });
  return new PrismaClient({ adapter });
}

export const prisma = globalForPrisma.prisma ?? createClient();
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
