import "server-only";
import { redirect } from "next/navigation";
import { getSessionUser, type SessionUser } from "./session";

/**
 * Data access layer for the admin panel. Every admin page and every Server Action calls this,
 * close to the data. The proxy's cookie check is only a fast path, never the gate.
 */
export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/admin/login");
  return user;
}

/** Deleting providers and categories removes many coupons at once, so it needs the ADMIN role. */
export const canDeleteCatalog = (user: SessionUser) => user.role === "ADMIN";
