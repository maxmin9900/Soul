import { Router } from "express";
import { pingDb } from "../db";
import { API_VERSION } from "../version";

export const healthRouter = Router();

/** Unauthenticated liveness/readiness probe. Never leaks configuration. */
healthRouter.get("/health", async (_req, res) => {
  const up = await pingDb();
  res.status(up ? 200 : 503).json({ ok: up, version: API_VERSION, db: up ? "up" : "down" });
});
