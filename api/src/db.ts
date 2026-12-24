import { PrismaClient } from "@prisma/client";

export const db = new PrismaClient({
  log: process.env.PRISMA_LOG === "1" ? ["warn", "error"] : ["error"],
});

export async function pingDb(): Promise<boolean> {
  try {
    await db.$queryRaw`SELECT 1`;
    return true;
  } catch {
    return false;
  }
}
