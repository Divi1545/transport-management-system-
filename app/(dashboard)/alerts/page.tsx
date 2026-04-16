import type { Prisma } from "@prisma/client";
import { Suspense } from "react";
import { prisma } from "@/lib/prisma";
import { Topbar } from "@/components/layout/topbar";
import { AlertTable } from "@/components/alerts/alert-table";
import { AlertsFilters } from "./alerts-filters";

type Search = { [key: string]: string | string[] | undefined };

export default async function AlertsPage({ searchParams }: { searchParams: Search }) {
  const vehicleId = typeof searchParams.vehicle === "string" ? searchParams.vehicle : undefined;
  const severity = typeof searchParams.severity === "string" ? searchParams.severity : undefined;
  const status = typeof searchParams.status === "string" ? searchParams.status : undefined;
  const from = typeof searchParams.from === "string" ? searchParams.from : undefined;
  const to = typeof searchParams.to === "string" ? searchParams.to : undefined;

  const where: Prisma.FraudAlertWhereInput = {};

  if (vehicleId && vehicleId !== "all") where.vehicleId = vehicleId;
  if (severity && severity !== "all") where.severity = severity;
  if (status === "open") where.acknowledged = false;
  if (status === "ack") where.acknowledged = true;

  const alertedAt: Prisma.DateTimeFilter = {};
  if (from) alertedAt.gte = new Date(`${from}T00:00:00`);
  if (to) alertedAt.lte = new Date(`${to}T23:59:59.999`);
  if (Object.keys(alertedAt).length) where.alertedAt = alertedAt;

  const [vehicles, alerts] = await Promise.all([
    prisma.vehicle.findMany({ orderBy: { plateNumber: "asc" } }),
    prisma.fraudAlert.findMany({
      where,
      orderBy: { alertedAt: "desc" },
      take: 150,
      include: { vehicle: true },
    }),
  ]);

  const enriched = await Promise.all(
    alerts.map(async (a) => {
      const [readings, offReading] = await Promise.all([
        prisma.fuelReading.findMany({
          where: {
            vehicleId: a.vehicleId,
            timestamp: { gte: a.engineOffTime, lte: a.engineOnTime },
          },
          orderBy: { timestamp: "asc" },
        }),
        prisma.fuelReading.findFirst({
          where: { vehicleId: a.vehicleId, timestamp: { lte: a.engineOffTime } },
          orderBy: { timestamp: "desc" },
        }),
      ]);

      return {
        id: a.id,
        plateNumber: a.vehicle.plateNumber,
        driverName: a.vehicle.driverName,
        severity: a.severity,
        fuelMissing: a.fuelMissing,
        fuelAtEngineOff: a.fuelAtEngineOff,
        fuelAtEngineOn: a.fuelAtEngineOn,
        engineOffTime: a.engineOffTime.toISOString(),
        engineOnTime: a.engineOnTime.toISOString(),
        acknowledged: a.acknowledged,
        notes: a.notes,
        aiExplanation: a.aiExplanation,
        readings: readings.map((r) => ({ t: r.timestamp.toISOString(), fuel: r.fuelLevel })),
        lat: offReading?.latitude ?? null,
        lon: offReading?.longitude ?? null,
      };
    })
  );

  return (
    <>
      <Topbar title="Alert history" />
      <main className="flex-1 space-y-6 p-6">
        <Suspense fallback={<div className="h-24 animate-pulse rounded-lg bg-[#111111]" />}>
          <AlertsFilters vehicles={vehicles.map((v) => ({ id: v.id, plateNumber: v.plateNumber }))} />
        </Suspense>
        <AlertTable alerts={enriched} />
      </main>
    </>
  );
}
