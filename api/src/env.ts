import type { Role } from "./permissions";

function required(name: string): string {
  const v = process.env[name];
  if (!v || !v.trim()) throw new Error(`Missing required environment variable ${name}`);
  return v.trim();
}

function list(name: string): string[] {
  return (process.env[name] ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function int(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw || !raw.trim()) return fallback;
  const n = Number(raw);
  if (!Number.isFinite(n)) throw new Error(`Environment variable ${name} must be a number`);
  return Math.trunc(n);
}

const ROLES: Role[] = ["CEO", "HR_MANAGER", "DEPARTMENT_MANAGER", "FINANCE_MANAGER", "EMPLOYEE"];

function asRole(raw: string | undefined, fallback: Role): Role {
  if (!raw) return fallback;
  const up = raw.trim().toUpperCase();
  if ((ROLES as string[]).includes(up)) return up as Role;
  throw new Error(`Unknown role "${raw}". Expected one of ${ROLES.join(", ")}`);
}

export interface ApiKeyConfig {
  /** The secret itself. Never logged. */
  key: string;
  role: Role;
  /** Scope for a DEPARTMENT_MANAGER-roled key. */
  departmentId: string | null;
  /** Stable label used in audit trails / activity byName. Derived, contains no secret material. */
  label: string;
}

/**
 * API_KEYS is a comma-separated list. Each entry is `secret`, `secret|ROLE` or `secret|ROLE|departmentId`.
 * The role defaults to API_KEY_ROLE (itself defaulting to HR_MANAGER).
 */
function apiKeys(defaultRole: Role): ApiKeyConfig[] {
  return list("API_KEYS").map((entry, i) => {
    const [key, role, departmentId] = entry.split("|").map((s) => s.trim());
    if (!key) throw new Error("API_KEYS contains an empty entry");
    if (key.length < 16) throw new Error(`API_KEYS entry #${i + 1} is shorter than 16 characters`);
    return {
      key,
      role: asRole(role, defaultRole),
      departmentId: departmentId || null,
      label: `api-key-${i + 1}`,
    };
  });
}

const defaultKeyRole = asRole(process.env.API_KEY_ROLE, "HR_MANAGER");

export const env = {
  nodeEnv: process.env.NODE_ENV ?? "development",
  databaseUrl: required("DATABASE_URL"),
  port: int("PORT", 6002),
  jwtSecret: process.env.JWT_SECRET?.trim() ?? "",
  jwtTtlSeconds: int("JWT_TTL_SECONDS", 12 * 60 * 60),
  apiKeys: apiKeys(defaultKeyRole),
  /** Optional: an existing User email that API-key requests act as (gives them a real actor for AuditLog). */
  apiKeyUserEmail: process.env.API_KEY_USER_EMAIL?.trim() || null,
  corsOrigins: list("CORS_ORIGINS"),
  rateLimitWindowMs: int("RATE_LIMIT_WINDOW_MS", 60_000),
  rateLimitMax: int("RATE_LIMIT_MAX", 240),
  trustProxy: (process.env.TRUST_PROXY ?? "").trim(),
} as const;

export function assertRuntimeConfig(): void {
  if (!env.jwtSecret && env.apiKeys.length === 0) {
    throw new Error("Configure JWT_SECRET (for /v1/auth/login) and/or API_KEYS — the API refuses to start with no way to authenticate.");
  }
  if (env.jwtSecret && env.jwtSecret.length < 32) {
    throw new Error("JWT_SECRET must be at least 32 characters.");
  }
}
