"use server";

import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function acknowledgeAlert(alertId: string) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) throw new Error("Unauthorized");

  await prisma.fraudAlert.update({
    where: { id: alertId },
    data: {
      acknowledged: true,
      acknowledgedBy: session.user.email,
      acknowledgedAt: new Date(),
    },
  });

  revalidatePath("/dashboard");
  revalidatePath("/alerts");
}

export async function updateAlertNotes(alertId: string, notes: string) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) throw new Error("Unauthorized");

  await prisma.fraudAlert.update({
    where: { id: alertId },
    data: { notes },
  });

  revalidatePath("/alerts");
}
