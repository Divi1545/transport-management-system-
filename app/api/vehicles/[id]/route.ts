import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const vehicle = await prisma.vehicle.update({
    where: { id: params.id },
    data: {
      ...(body.wialonUnitId !== undefined && { wialonUnitId: String(body.wialonUnitId) }),
      ...(body.plateNumber !== undefined && { plateNumber: String(body.plateNumber) }),
      ...(body.model !== undefined && { model: String(body.model) }),
      ...(body.driverName !== undefined && {
        driverName: body.driverName ? String(body.driverName) : null,
      }),
      ...(body.isActive !== undefined && { isActive: Boolean(body.isActive) }),
    },
  });
  return NextResponse.json(vehicle);
}
