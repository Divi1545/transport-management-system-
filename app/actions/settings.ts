"use server";

import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export type SettingsForm = {
  wialonToken?: string | null;
  telegramBotToken?: string | null;
  telegramChatId?: string | null;
};

export async function saveAppSettings(data: SettingsForm) {
  const session = await getServerSession(authOptions);
  if (!session) throw new Error("Unauthorized");

  await prisma.appSettings.upsert({
    where: { id: "default" },
    create: {
      id: "default",
      wialonToken: emptyToNull(data.wialonToken),
      telegramBotToken: emptyToNull(data.telegramBotToken),
      telegramChatId: emptyToNull(data.telegramChatId),
    },
    update: {
      ...(data.wialonToken !== undefined && { wialonToken: emptyToNull(data.wialonToken) }),
      ...(data.telegramBotToken !== undefined && {
        telegramBotToken: emptyToNull(data.telegramBotToken),
      }),
      ...(data.telegramChatId !== undefined && {
        telegramChatId: emptyToNull(data.telegramChatId),
      }),
    },
  });

  revalidatePath("/settings");
}

export async function updateVehicleThresholds(
  vehicleId: string,
  thresholds: {
    sigmaHighOverride?: number | null;
    sigmaMediumOverride?: number | null;
    sigmaLowOverride?: number | null;
  }
) {
  const session = await getServerSession(authOptions);
  if (!session) throw new Error("Unauthorized");

  await prisma.vehicle.update({
    where: { id: vehicleId },
    data: {
      sigmaHighOverride: thresholds.sigmaHighOverride ?? null,
      sigmaMediumOverride: thresholds.sigmaMediumOverride ?? null,
      sigmaLowOverride: thresholds.sigmaLowOverride ?? null,
    },
  });
  revalidatePath("/settings");
  revalidatePath("/vehicles");
}

function emptyToNull(v?: string | null) {
  if (v === undefined) return undefined;
  if (v === null) return null;
  const t = v.trim();
  return t.length ? t : null;
}
