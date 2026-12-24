import { scryptSync, timingSafeEqual } from "node:crypto";

/**
 * Verbatim mirror of `verifyPassword` in src/server/auth.ts:
 * stored hashes are `${saltHex}:${scrypt(password, saltHex, 64)Hex}`.
 */
export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  let expected: Buffer;
  try {
    expected = Buffer.from(hash, "hex");
  } catch {
    return false;
  }
  if (expected.length !== 64) return false;
  const candidate = scryptSync(password, salt, 64);
  return candidate.length === expected.length && timingSafeEqual(candidate, expected);
}
