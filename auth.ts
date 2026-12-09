import { cookies, headers } from "next/headers";
import { createHmac, timingSafeEqual } from "crypto";
import { db } from "@/db";
import { adminCredentials } from "@/db/schema";
import { eq, sql } from "drizzle-orm";
import { hashPassword, verifyPassword } from "@/lib/customer";

export const ADMIN_COOKIE = "lx_admin";
const TOKEN_VERSION = "v4";
const USERNAME = "owner";

export function adminPassword() {
  return process.env.ADMIN_PASSWORD || "admin123";
}

function sessionSecret() {
  return process.env.SESSION_SECRET || `preview-only:${adminPassword()}:najeeb`;
}

function safeEqual(a: string, b: string) {
  const aa = Buffer.from(a);
  const bb = Buffer.from(b);
  return aa.length === bb.length && timingSafeEqual(aa, bb);
}

function csv(name: string) {
  return (process.env[name] || "").split(",").map((x) => x.trim().toLowerCase()).filter(Boolean);
}

export async function ensureAdminCredential() {
  const [row] = await db.select().from(adminCredentials).where(eq(adminCredentials.username, USERNAME));
  if (row) return row;
  const [created] = await db
    .insert(adminCredentials)
    .values({ username: USERNAME, passwordHash: hashPassword(adminPassword()), sessionVersion: 1 })
    .onConflictDoNothing()
    .returning();
  if (created) return created;
  const [existing] = await db.select().from(adminCredentials).where(eq(adminCredentials.username, USERNAME));
  if (!existing) throw new Error("Unable to initialize owner credential");
  return existing;
}

export async function verifyAdminPassword(password: string) {
  const credential = await ensureAdminCredential();
  return verifyPassword(password, credential.passwordHash);
}

export async function adminToken() {
  const credential = await ensureAdminCredential();
  const signature = createHmac("sha256", sessionSecret())
    .update(`${TOKEN_VERSION}:${credential.id}:${credential.sessionVersion}:${credential.passwordChangedAt.toISOString()}`)
    .digest("base64url");
  return `${TOKEN_VERSION}.${credential.sessionVersion}.${signature}`;
}

/** Optional production boundary for the private owner deployment. */
export async function adminBoundaryAllowed() {
  if ((process.env.APP_MODE || "combined").toLowerCase() === "customer") return false;
  const h = await headers();
  const host = (h.get("x-forwarded-host") || h.get("host") || "").split(":")[0].toLowerCase();
  const ip = (h.get("x-forwarded-for") || h.get("x-real-ip") || "").split(",")[0].trim().toLowerCase();
  const identity = (h.get("cf-access-authenticated-user-email") || h.get("x-admin-email") || "").toLowerCase();
  const hosts = csv("ADMIN_ALLOWED_HOSTS");
  const ips = csv("ADMIN_ALLOWED_IPS");
  const emails = csv("ADMIN_ZERO_TRUST_EMAILS");
  if (hosts.length && !hosts.includes(host)) return false;
  if (ips.length && !ips.includes(ip)) return false;
  if (emails.length && !emails.includes(identity)) return false;
  return true;
}

export async function requireAdmin() {
  if (!(await adminBoundaryAllowed())) return false;
  const store = await cookies();
  const supplied = store.get(ADMIN_COOKIE)?.value ?? "";
  if (!supplied) return false;
  return safeEqual(supplied, await adminToken());
}

export async function changeAdminPassword(currentPassword: string, nextPassword: string) {
  const credential = await ensureAdminCredential();
  if (!verifyPassword(currentPassword, credential.passwordHash)) {
    return { ok: false as const, error: "كلمة المرور الحالية غير صحيحة" };
  }
  if (nextPassword.length < 14 || !/[A-Z]/.test(nextPassword) || !/[a-z]/.test(nextPassword) || !/\d/.test(nextPassword) || !/[^A-Za-z0-9]/.test(nextPassword)) {
    return { ok: false as const, error: "كلمة المرور الجديدة يجب أن تكون 14 حرفاً على الأقل وتحتوي حرفاً كبيراً وصغيراً ورقماً ورمزاً" };
  }
  if (safeEqual(currentPassword, nextPassword)) {
    return { ok: false as const, error: "كلمة المرور الجديدة يجب أن تختلف عن الحالية" };
  }
  await db
    .update(adminCredentials)
    .set({
      passwordHash: hashPassword(nextPassword),
      sessionVersion: sql`${adminCredentials.sessionVersion} + 1`,
      passwordChangedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(adminCredentials.id, credential.id));
  return { ok: true as const };
}

export async function revokeAdminSessions() {
  const credential = await ensureAdminCredential();
  await db
    .update(adminCredentials)
    .set({ sessionVersion: sql`${adminCredentials.sessionVersion} + 1`, updatedAt: new Date() })
    .where(eq(adminCredentials.id, credential.id));
}

export function authConfiguration() {
  const hostRestricted = csv("ADMIN_ALLOWED_HOSTS").length > 0;
  const networkRestricted = csv("ADMIN_ALLOWED_IPS").length > 0 || csv("ADMIN_ZERO_TRUST_EMAILS").length > 0;
  return {
    customPassword: !!process.env.ADMIN_PASSWORD,
    customSessionSecret: !!process.env.SESSION_SECRET,
    hostRestricted,
    networkRestricted,
    ownerMode: (process.env.APP_MODE || "combined").toLowerCase() !== "customer",
    productionReady: !!process.env.ADMIN_PASSWORD && !!process.env.SESSION_SECRET && hostRestricted && networkRestricted,
  };
}
