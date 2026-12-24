import { db } from "./db";

// Imported requests and the demo fixtures can arrive out of numeric order.
export async function nextRequestCode() {
  const [row] = await db.$queryRaw<{ last: string }[]>`
    SELECT COALESCE(MAX(substring(code from 4)::numeric), 0)::text AS last
    FROM "HiringRequest" WHERE code ~ '^HR-[0-9]+$'`;
  return "HR-" + String(Number(row.last) + 1).padStart(3, "0");
}
