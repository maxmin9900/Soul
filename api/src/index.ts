import type { Server } from "node:http";
import { createApp } from "./app";
import { db } from "./db";
import { assertRuntimeConfig, env } from "./env";
import { logError, logInfo } from "./logger";
import { API_VERSION } from "./version";

function main(): void {
  assertRuntimeConfig();

  const app = createApp();
  const server: Server = app.listen(env.port, () => {
    // Secrets are never logged — only counts and non-sensitive settings.
    logInfo("soul-api listening", {
      port: env.port,
      version: API_VERSION,
      nodeEnv: env.nodeEnv,
      apiKeys: env.apiKeys.length,
      jwtLogin: Boolean(env.jwtSecret),
      corsOrigins: env.corsOrigins.length,
    });
  });

  server.headersTimeout = 65_000;
  server.requestTimeout = 60_000;

  let shuttingDown = false;
  const shutdown = (signal: string) => {
    if (shuttingDown) return;
    shuttingDown = true;
    logInfo("shutting down", { signal });
    const force = setTimeout(() => {
      logError("shutdown", new Error("forced exit after 10s grace period"));
      process.exit(1);
    }, 10_000);
    force.unref();

    server.close(async (err) => {
      if (err) logError("server.close", err);
      try {
        await db.$disconnect();
      } catch (e) {
        logError("prisma.disconnect", e);
      }
      clearTimeout(force);
      process.exit(err ? 1 : 0);
    });
  };

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("unhandledRejection", (reason) => logError("unhandledRejection", reason));
  process.on("uncaughtException", (e) => {
    logError("uncaughtException", e);
    shutdown("uncaughtException");
  });
}

main();
