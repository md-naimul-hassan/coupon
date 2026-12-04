"use server";

import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getDummyHash, verifyPassword } from "@/src/lib/auth/password";
import { createSession, deleteSession } from "@/src/lib/auth/session";
import { prisma } from "@/src/lib/db";
import { LOGIN_FIELDS, errorState, formToObject, loginSchema, type FormState } from "../validation";

const WINDOW_MS = 15 * 60_000;
const MAX_PER_EMAIL = 5;
const MAX_PER_IP = 20;

const attemptKey = (kind: string, value: string) => `${kind}:${createHash("sha256").update(value).digest("hex").slice(0, 32)}`;

/** Only same-site admin paths are allowed as the post-login destination. */
function safeNext(value: FormDataEntryValue | null) {
  const v = typeof value === "string" ? value : "";
  return v.startsWith("/admin") && !v.startsWith("//") && !v.includes("\\") ? v : "/admin";
}

export async function login(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = formToObject(formData, { fields: LOGIN_FIELDS });
  const values = { email: raw.email, next: raw.next };
  const parsed = loginSchema.safeParse(raw);
  if (!parsed.success) return errorState(parsed.error, values);
  const { email, password } = parsed.data;

  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const emailKey = attemptKey("email", email);
  const ipKey = attemptKey("ip", ip);
  const since = new Date(Date.now() - WINDOW_MS);
  const [byEmail, byIp] = await Promise.all([
    prisma.loginAttempt.count({ where: { key: emailKey, createdAt: { gte: since } } }),
    prisma.loginAttempt.count({ where: { key: ipKey, createdAt: { gte: since } } }),
  ]);
  if (byEmail >= MAX_PER_EMAIL || byIp >= MAX_PER_IP) {
    return { ok: false, message: "Too many sign-in attempts. Wait 15 minutes, then try again.", values };
  }

  const user = await prisma.user.findUnique({ where: { email }, select: { id: true, passwordHash: true } });
  // Hash even when the email is unknown, so response time doesn't reveal which emails exist.
  const valid = await verifyPassword(password, user?.passwordHash ?? (await getDummyHash()));
  if (!user || !valid) {
    await prisma.loginAttempt.createMany({ data: [{ key: emailKey }, { key: ipKey }] });
    return { ok: false, message: "That email and password don’t match an admin account.", values };
  }

  await Promise.all([
    prisma.loginAttempt.deleteMany({ where: { OR: [{ key: emailKey }, { createdAt: { lt: new Date(Date.now() - 86_400_000) } }] } }),
    prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } }),
  ]);
  await createSession(user.id);
  redirect(safeNext(formData.get("next")));
}

export async function logout() {
  await deleteSession();
  redirect("/admin/login");
}
