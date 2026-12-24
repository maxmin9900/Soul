import type { NextFunction, Request, Response } from "express";

const REDACTED = "[redacted]";

/** Structured single-line request log: method, path, status, ms. Never includes bodies, tokens or headers. */
export function requestLogger(req: Request, res: Response, next: NextFunction): void {
  const start = process.hrtime.bigint();
  res.on("finish", () => {
    const ms = Number(process.hrtime.bigint() - start) / 1e6;
    // req.path drops the query string, which could otherwise carry a secret.
    const line = {
      t: new Date().toISOString(),
      method: req.method,
      path: req.baseUrl ? `${req.baseUrl}${req.path}` : req.path,
      status: res.statusCode,
      ms: Math.round(ms * 10) / 10,
      principal: res.locals.principalLabel ?? REDACTED,
    };
    process.stdout.write(`${JSON.stringify(line)}\n`);
  });
  next();
}

export function logError(scope: string, err: unknown): void {
  const message = err instanceof Error ? err.message : String(err);
  const stack = err instanceof Error ? err.stack : undefined;
  process.stderr.write(`${JSON.stringify({ t: new Date().toISOString(), level: "error", scope, message, stack })}\n`);
}

export function logInfo(message: string, extra?: Record<string, unknown>): void {
  process.stdout.write(`${JSON.stringify({ t: new Date().toISOString(), level: "info", message, ...extra })}\n`);
}
