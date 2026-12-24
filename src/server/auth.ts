import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { randomBytes, scryptSync, timingSafeEqual } from "crypto";
import { db } from "./db";
import type { Role, SessionUser } from "@/lib/permissions";

const COOKIE = "soul_session";
const SESSION_DAYS = 7;

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const candidate = scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, "hex");
  return candidate.length === expected.length && timingSafeEqual(candidate, expected);
}

export async function createSession(userId: string) {
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 864e5);
  await db.session.create({ data: { token, userId, expiresAt } });
  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
    // A `secure` cookie is dropped by the browser over plain HTTP, which would leave the
    // app stuck on the login screen when it is served on an IP without TLS. Opt in with
    // COOKIE_SECURE=true once a domain and HTTPS are in front of it.
    secure: process.env.COOKIE_SECURE === "true",
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await db.session.deleteMany({ where: { token } });
  jar.delete(COOKIE);
}

/** Cached per request. Returns null when not authenticated. */
export const getSession = cache(async (): Promise<SessionUser | null> => {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;
  const s = await db.session.findUnique({ where: { token }, include: { user: true } });
  if (!s || s.expiresAt < new Date() || !s.user.isActive) return null;
  return {
    userId: s.user.id,
    name: s.user.name,
    nameEn: s.user.nameEn,
    email: s.user.email,
    role: s.user.role as Role,
    departmentId: s.user.departmentId,
    employeeId: s.user.employeeId,
  };
});

/**
 * Every page and action starts here. A missing or expired session sends the
 * person to the login screen — throwing instead would surface Next's bare
 * "a server error occurred" page, which is what an expired cookie used to do.
 */
export async function requireSession(): Promise<SessionUser> {
  const s = await getSession();
  if (!s) redirect("/login");
  return s;
}

export async function audit(
  actorId: string | null,
  action: string,
  entityType: string,
  entityId?: string | null,
  details?: unknown,
) {
  await db.auditLog.create({
    data: {
      actorId,
      action,
      entityType,
      entityId: entityId ?? null,
      details: details ? JSON.stringify(details) : null,
    },
  });
}
