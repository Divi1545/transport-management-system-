import { subDays } from "date-fns";
import { prisma } from "@/lib/prisma";
import { Topbar } from "@/components/layout/topbar";
import { AnalyticsCharts } from "./analytics-charts";

export default async function AnalyticsPage() {
  const since = subDays(new Date(), 30);
  const vehicles = await prisma.vehicle.findMany({
    where: { isActive: true },
    orderBy: { plateNumber: "asc" },
  });

  const vehicleSeries = await Promise.all(
    vehicles.map(async (v) => {
      const readings = await prisma.fuelReading.findMany({
        where: { vehicleId: v.id, timestamp: { gte: subDays(new Date(), 14) } },
        orderBy: { timestamp: "asc" },
        take: 400,
      });

      const alerts = await prisma.fraudAlert.findMany({
        where: { vehicleId: v.id, alertedAt: { gte: since } },
        select: { alertedAt: true },
      });

      const bucket = new Map<string, number>();
      for (const a of alerts) {
        const wk = a.alertedAt.toISOString().slice(0, 10);
        bucket.set(wk, (bucket.get(wk) ?? 0) + 1);
      }
      const alertsByWeek = Array.from(bucket.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([week, count]) => ({ week, count }));

      return {
        id: v.id,
        plateNumber: v.plateNumber,
        readings: readings.map((r) => ({ t: r.timestamp.toISOString(), fuel: r.fuelLevel })),
        alertsByWeek,
      };
    })
  );

  const grouped = await prisma.fraudAlert.groupBy({
    by: ["vehicleId"],
    where: { alertedAt: { gte: since } },
    _count: { _all: true },
  });

  const topGroups = [...grouped]
    .sort((a, b) => b._count._all - a._count._all)
    .slice(0, 6);
  const topIds = topGroups.map((g) => g.vehicleId);
  const topVehicles = await prisma.vehicle.findMany({ where: { id: { in: topIds } } });
  const plateMap = new Map(topVehicles.map((v) => [v.id, v.plateNumber]));
  const topFraud = topGroups.map((g) => ({
    plateNumber: plateMap.get(g.vehicleId) ?? g.vehicleId,
    count: g._count._all,
  }));

  return (
    <>
      <Topbar title="Fuel analytics" />
      <main className="flex-1 space-y-6 p-6">
        {vehicleSeries.length === 0 ? (
          <p className="text-sm text-[#888888]">Add active vehicles to see charts.</p>
        ) : (
          <AnalyticsCharts vehicles={vehicleSeries} topFraud={topFraud} />
        )}
      </main>
    </>
  );
}
