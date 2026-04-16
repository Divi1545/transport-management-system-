"use server";

import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export type VehicleForm = {
  wialonUnitId: string;
  plateNumber: string;
  model: string;
  driverName?: string | null;
};

export async function createVehicle(data: VehicleForm) {
  const session = await getServerSession(authOptions);
  if (!session) throw new Error("Unauthorized");

  await prisma.vehicle.create({
    data: {
      wialonUnitId: data.wialonUnitId.trim(),
      plateNumber: data.plateNumber.trim(),
      model: data.model.trim(),
      driverName: data.driverName?.trim() || null,
    },
  });
  revalidatePath("/vehicles");
  revalidatePath("/dashboard");
}

export async function updateVehicle(
  id: string,
  data: Partial<VehicleForm> & { isActive?: boolean }
) {
  const session = await getServerSession(authOptions);
  if (!session) throw new Error("Unauthorized");

  await prisma.vehicle.update({
    where: { id },
    data: {
      ...(data.wialonUnitId !== undefined && { wialonUnitId: data.wialonUnitId.trim() }),
      ...(data.plateNumber !== undefined && { plateNumber: data.plateNumber.trim() }),
      ...(data.model !== undefined && { model: data.model.trim() }),
      ...(data.driverName !== undefined && {
        driverName: data.driverName?.trim() || null,
      }),
      ...(data.isActive !== undefined && { isActive: data.isActive }),
    },
  });
  revalidatePath("/vehicles");
  revalidatePath("/dashboard");
}
