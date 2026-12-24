import express, { type NextFunction, type Request, type Response } from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { ZodError } from "zod";
import { env } from "./env";
import { ApiError } from "./errors";
import { flattenZod } from "./http";
import { logError, requestLogger } from "./logger";
import { openApiDocument } from "./openapi";
import { authenticate } from "./auth/middleware";
import { authRouter } from "./routes/auth";
import { candidateRouter } from "./routes/candidates";
import { healthRouter } from "./routes/health";
import { orgRouter } from "./routes/org";
import { statsRouter } from "./routes/stats";
import { talentRouter } from "./routes/talent";

export function createApp(): express.Express {
  const app = express();

  if (env.trustProxy) app.set("trust proxy", env.trustProxy === "true" ? 1 : env.trustProxy);
  app.disable("x-powered-by");
  app.set("etag", false);

  app.use(helmet({ contentSecurityPolicy: false, crossOriginResourcePolicy: { policy: "cross-origin" } }));
  app.use(
    cors({
      // No CORS_ORIGINS configured → no browser origin is allowed (server-to-server still works).
      origin: env.corsOrigins.length ? env.corsOrigins : false,
      methods: ["GET", "POST", "PATCH", "OPTIONS"],
      allowedHeaders: ["Authorization", "Content-Type"],
      maxAge: 600,
    }),
  );
  app.use(express.json({ limit: "1mb" }));
  app.use(requestLogger);

  app.use(
    rateLimit({
      windowMs: env.rateLimitWindowMs,
      limit: env.rateLimitMax,
      standardHeaders: "draft-7",
      legacyHeaders: false,
      // /health is polled by the container healthcheck and must never be throttled.
      skip: (req) => req.path === "/health",
      handler: (_req, res) => {
        res.status(429).json({ error: { code: "RATE_LIMITED", message: "Too many requests — slow down." } });
      },
    }),
  );

  // ── Public
  app.use("/", healthRouter);
  app.get("/v1/openapi.json", (_req, res) => {
    res.type("application/json; charset=utf-8").send(JSON.stringify(openApiDocument, null, 2));
  });
  app.use("/v1", authRouter);

  // ── Authenticated
  app.use("/v1", authenticate, orgRouter);
  app.use("/v1", authenticate, talentRouter);
  app.use("/v1", authenticate, candidateRouter);
  app.use("/v1", authenticate, statsRouter);

  app.use((_req, res) => {
    res.status(404).json({ error: { code: "NOT_FOUND", message: "No such endpoint. See GET /v1/openapi.json." } });
  });

  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- Express identifies error handlers by arity.
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof ApiError) {
      res.status(err.status).json({
        error: { code: err.code, message: err.message, ...(err.details === undefined ? {} : { details: err.details }) },
      });
      return;
    }
    if (err instanceof ZodError) {
      res.status(422).json({ error: { code: "UNPROCESSABLE", message: "Invalid request.", details: flattenZod(err) } });
      return;
    }
    if (err instanceof SyntaxError && "body" in err) {
      res.status(400).json({ error: { code: "BAD_REQUEST", message: "Request body is not valid JSON." } });
      return;
    }
    logError("unhandled", err);
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error." } });
  });

  return app;
}
