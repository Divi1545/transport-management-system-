import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const vehicles = await prisma.vehicle.findMany({ orderBy: { plateNumber: "asc" } });
  return NextResponse.json(vehicles);
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const vehicle = await prisma.vehicle.create({
    data: {
      wialonUnitId: String(body.wialonUnitId),
      plateNumber: String(body.plateNumber),
      model: String(body.model),
      driverName: body.driverName ? String(body.driverName) : null,
    },
  });
  return NextResponse.json(vehicle);
}
