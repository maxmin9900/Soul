import { timingSafeEqual } from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import { db } from "../db";
import { env, type ApiKeyConfig } from "../env";
import { forbidden, unauthorized } from "../errors";
import { can, hasPermission, type Permission, type Role } from "../permissions";
import { verifyToken } from "./tokens";
import type { Principal } from "./principal";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      principal?: Principal;
    }
  }
}

function safeEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a, "utf8");
  const bb = Buffer.from(b, "utf8");
  if (ba.length !== bb.length) return false;
  return timingSafeEqual(ba, bb);
}

function matchApiKey(presented: string): ApiKeyConfig | null {
  for (const cfg of env.apiKeys) if (safeEqual(cfg.key, presented)) return cfg;
  return null;
}

/** Cache of the optional service User backing API-key calls, so we don't hit the DB per request. */
let serviceUserCache: { userId: string; name: string; nameEn: string; email: string; departmentId: string | null; employeeId: string | null } | null = null;

async function apiKeyPrincipal(cfg: ApiKeyConfig): Promise<Principal> {
  if (env.apiKeyUserEmail) {
    if (!serviceUserCache) {
      const u = await db.user.findUnique({ where: { email: env.apiKeyUserEmail } });
      if (!u || !u.isActive) throw unauthorized("API_KEY_USER_EMAIL does not resolve to an active user.");
      serviceUserCache = { userId: u.id, name: u.name, nameEn: u.nameEn, email: u.email, departmentId: u.departmentId, employeeId: u.employeeId };
    }
    const u = serviceUserCache;
    return {
      kind: "api-key",
      userId: u.userId,
      name: u.name,
      nameEn: u.nameEn,
      email: u.email,
      role: cfg.role,
      departmentId: cfg.departmentId ?? u.departmentId,
      employeeId: u.employeeId,
      auditActorId: u.userId,
      label: cfg.label,
    };
  }
  return {
    kind: "api-key",
    userId: `apikey:${cfg.label}`,
    name: `Soul API (${cfg.label})`,
    nameEn: `Soul API (${cfg.label})`,
    email: `${cfg.label}@service.local`,
    role: cfg.role,
    departmentId: cfg.departmentId,
    employeeId: null,
    auditActorId: null,
    label: cfg.label,
  };
}

/** Every route below `/v1` goes through this. `Authorization: Bearer <api-key | jwt>`. */
export async function authenticate(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const header = req.get("authorization") ?? "";
    const [scheme, ...rest] = header.split(" ");
    const token = rest.join(" ").trim();
    if (!scheme || scheme.toLowerCase() !== "bearer" || !token) {
      throw unauthorized("Provide `Authorization: Bearer <api-key|jwt>`.");
    }

    const keyCfg = matchApiKey(token);
    let principal: Principal;
    if (keyCfg) {
      principal = await apiKeyPrincipal(keyCfg);
    } else {
      const claims = verifyToken(token);
      const user = await db.user.findUnique({ where: { id: claims.sub } });
      if (!user || !user.isActive) throw unauthorized("User no longer active.");
      principal = {
        kind: "jwt",
        userId: user.id,
        name: user.name,
        nameEn: user.nameEn,
        email: user.email,
        // Role/scope always come from the database, never from the token body.
        role: user.role as Role,
        departmentId: user.departmentId,
        employeeId: user.employeeId,
        auditActorId: user.id,
        label: `user:${user.id}`,
      };
    }

    req.principal = principal;
    res.locals.principalLabel = principal.label;
    next();
  } catch (e) {
    next(e);
  }
}

export function principal(req: Request): Principal {
  if (!req.principal) throw unauthorized();
  return req.principal;
}

/** Route guard for a global (non department-scoped) permission. */
export function requirePermission(p: Permission) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const me = principal(req);
    if (!hasPermission(me.role, p)) return next(forbidden());
    next();
  };
}

/** Permission assertion for use inside a handler. */
export function assertCan(req: Request, p: Permission): void {
  if (!can(principal(req).role, p)) throw forbidden();
}
