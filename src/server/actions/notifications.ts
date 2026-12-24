"use server";

import { revalidatePath } from "next/cache";
import { db } from "../db";
import { requireSession } from "../auth";

export async function markNotificationsRead(id?: string) {
  const { userId, employeeId } = await requireSession();
  if (id !== undefined && typeof id !== "string") throw new Error("Invalid notification");
  await db.$transaction(async tx => {
    const changed = await tx.notification.updateManyAndReturn({
      where: { userId, read: false, id }, data: { read: true }, select: { link: true },
    });
    const ids = changed.flatMap(n => n.link?.match(/^\/me\?announcement=([\w-]+)/)?.[1] ?? []);
    if (employeeId && ids.length) {
      const current = await tx.announcement.findMany({ where: { id: { in: ids } }, select: { id: true } });
      await tx.announcementRead.createMany({
        data: current.map(a => ({ employeeId, announcementId: a.id })), skipDuplicates: true,
      });
    }
  });
  revalidatePath("/me");
}
