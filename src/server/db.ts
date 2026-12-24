import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const db =
  globalForPrisma.prisma ??
  new PrismaClient({
    // Attachment contents are fetched only by the authorized download/index routes.
    omit: {
      orgDocument: { fileBytes: true }, announcement: { fileBytes: true },
      workReport: { fileBytes: true }, employeeDocument: { fileBytes: true },
    },
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
