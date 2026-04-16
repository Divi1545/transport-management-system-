import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import type { Prisma } from "@prisma/client";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const vehicleId = searchParams.get("vehicle") ?? undefined;
  const severity = searchParams.get("severity") ?? undefined;
  const status = searchParams.get("status") ?? undefined;
  const from = searchParams.get("from") ?? undefined;
  const to = searchParams.get("to") ?? undefined;

  const where: Prisma.FraudAlertWhereInput = {};
  if (vehicleId && vehicleId !== "all") where.vehicleId = vehicleId;
  if (severity && severity !== "all") where.severity = severity;
  if (status === "open") where.acknowledged = false;
  if (status === "ack") where.acknowledged = true;

  const alertedAt: Prisma.DateTimeFilter = {};
  if (from) alertedAt.gte = new Date(`${from}T00:00:00`);
  if (to) alertedAt.lte = new Date(`${to}T23:59:59.999`);
  if (Object.keys(alertedAt).length) where.alertedAt = alertedAt;

  const alerts = await prisma.fraudAlert.findMany({
    where,
    orderBy: { alertedAt: "desc" },
    take: 200,
    include: { vehicle: true },
  });

  return NextResponse.json(alerts);
}
