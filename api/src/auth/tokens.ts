import jwt from "jsonwebtoken";
import { env } from "../env";
import type { Role } from "../permissions";
import { unauthorized } from "../errors";

export interface JwtClaims {
  sub: string;
  name: string;
  email: string;
  role: Role;
  departmentId: string | null;
  employeeId: string | null;
}

const ISSUER = "soul-api";
const AUDIENCE = "soul";

export function signToken(claims: JwtClaims): { token: string; expiresIn: number; expiresAt: string } {
  if (!env.jwtSecret) throw unauthorized("Password login is disabled: JWT_SECRET is not configured.");
  const token = jwt.sign(claims, env.jwtSecret, {
    algorithm: "HS256",
    expiresIn: env.jwtTtlSeconds,
    issuer: ISSUER,
    audience: AUDIENCE,
  });
  return {
    token,
    expiresIn: env.jwtTtlSeconds,
    expiresAt: new Date(Date.now() + env.jwtTtlSeconds * 1000).toISOString(),
  };
}

export function verifyToken(token: string): JwtClaims {
  if (!env.jwtSecret) throw unauthorized("Bearer token rejected: JWT_SECRET is not configured.");
  try {
    // `algorithms` is pinned so a token cannot downgrade itself to `none`.
    const decoded = jwt.verify(token, env.jwtSecret, {
      algorithms: ["HS256"],
      issuer: ISSUER,
      audience: AUDIENCE,
    });
    if (typeof decoded === "string") throw new Error("unexpected token payload");
    return decoded as unknown as JwtClaims;
  } catch {
    throw unauthorized("Invalid or expired token.");
  }
}
