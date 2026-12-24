import { Router } from "express";
import { z } from "zod";
import { db } from "../db";
import { verifyPassword } from "../auth/password";
import { signToken } from "../auth/tokens";
import { unauthorized } from "../errors";
import { parse } from "../http";
import type { Role } from "../permissions";

export const authRouter = Router();

const loginSchema = z.object({
  email: z.string().trim().email().max(320),
  password: z.string().min(1).max(512),
});

/**
 * POST /v1/auth/login — mirrors `loginAction` in src/server/actions/auth.ts:
 * same scrypt scheme, same "inactive user cannot log in" rule, same audit trail.
 * The password is never logged and never echoed back.
 */
authRouter.post("/auth/login", async (req, res) => {
  const body = parse(loginSchema, req.body);
  const email = body.email.toLowerCase();

  const user = await db.user.findUnique({ where: { email } });
  if (!user || !user.isActive || !verifyPassword(body.password, user.passwordHash)) {
    await db.auditLog.create({
      data: {
        actorId: user?.id ?? null,
        action: "auth.login.failed",
        entityType: "User",
        entityId: user?.id ?? null,
        details: JSON.stringify({ email, via: "api" }),
      },
    });
    throw unauthorized("اطلاعات ورود نادرست است.");
  }

  const { token, expiresIn, expiresAt } = signToken({
    sub: user.id,
    name: user.name,
    email: user.email,
    role: user.role as Role,
    departmentId: user.departmentId,
    employeeId: user.employeeId,
  });

  await db.auditLog.create({
    data: { actorId: user.id, action: "auth.login", entityType: "User", entityId: user.id, details: JSON.stringify({ via: "api" }) },
  });

  res.json({
    data: {
      token,
      tokenType: "Bearer",
      expiresIn,
      expiresAt,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        departmentId: user.departmentId,
        employeeId: user.employeeId,
      },
    },
  });
});
