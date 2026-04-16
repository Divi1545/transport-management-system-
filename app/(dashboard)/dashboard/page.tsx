import { prisma } from "@/lib/prisma";
import { Topbar } from "@/components/layout/topbar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertFeed } from "@/components/dashboard/alert-feed";
import { FleetStatusTable } from "@/components/dashboard/fleet-status";
import { rollingWeekStart, startOfDayColombo } from "@/lib/format";

export default async function DashboardPage() {
  const todayStart = startOfDayColombo();
  const weekStart = rollingWeekStart();

  const [activeCount, alertsToday, alertsWeek, lastSync, recentAlerts, vehicles, alertGroups] =
    await Promise.all([
      prisma.vehicle.count({ where: { isActive: true } }),
      prisma.fraudAlert.count({ where: { alertedAt: { gte: todayStart } } }),
      prisma.fraudAlert.count({ where: { alertedAt: { gte: weekStart } } }),
      prisma.syncLog.findFirst({ orderBy: { syncedAt: "desc" } }),
      prisma.fraudAlert.findMany({
        orderBy: { alertedAt: "desc" },
        take: 20,
        include: { vehicle: true },
      }),
      prisma.vehicle.findMany({
        where: { isActive: true },
        include: {
          vehicleBaselines: true,
          fuelReadings: { orderBy: { timestamp: "desc" }, take: 1 },
        },
        orderBy: { plateNumber: "asc" },
      }),
      prisma.fraudAlert.groupBy({
        by: ["vehicleId"],
        where: { alertedAt: { gte: weekStart } },
        _count: { _all: true },
      }),
    ]);

  const alertMap = new Map(alertGroups.map((g) => [g.vehicleId, g._count._all]));

  const fleetRows = vehicles.map((v) => {
    const last = v.fuelReadings[0];
    return {
      id: v.id,
      plateNumber: v.plateNumber,
      driverName: v.driverName,
      lastFuel: last
        ? {
            level: last.fuelLevel,
            at: last.timestamp,
            engineOn: last.engineOn,
          }
        : null,
      baseline: Boolean(v.vehicleBaselines[0]?.sampleCount && v.vehicleBaselines[0].sampleCount >= 10),
      alertsWeek: alertMap.get(v.id) ?? 0,
    };
  });

  return (
    <>
      <Topbar title="Operations overview" />
      <main className="flex-1 space-y-8 p-6">
        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <StatCard title="Active trucks" value={activeCount} hint="Wialon-tracked fleet" />
          <StatCard
            title="Alerts today"
            value={alertsToday}
            variant={alertsToday > 0 ? "danger" : "safe"}
          />
          <StatCard title="Alerts (7d)" value={alertsWeek} />
          <StatCard
            title="Last sync"
            value={lastSync ? lastSync.status : "—"}
            hint={
              lastSync
                ? new Date(lastSync.syncedAt).toLocaleString("en-LK", { timeZone: "Asia/Colombo" })
                : "No runs yet"
            }
          />
        </section>

        <div className="grid gap-6 xl:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Alert feed</CardTitle>
            </CardHeader>
            <CardContent>
              <AlertFeed
                alerts={recentAlerts.map((a) => ({
                  id: a.id,
                  plateNumber: a.vehicle.plateNumber,
                  driverName: a.vehicle.driverName,
                  fuelMissing: a.fuelMissing,
                  severity: a.severity,
                  alertedAt: a.alertedAt,
                  acknowledged: a.acknowledged,
                  aiExplanation: a.aiExplanation,
                }))}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Fleet status</CardTitle>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <FleetStatusTable rows={fleetRows} />
            </CardContent>
          </Card>
        </div>
      </main>
    </>
  );
}

function StatCard({
  title,
  value,
  hint,
  variant = "neutral",
}: {
  title: string;
  value: string | number;
  hint?: string;
  variant?: "neutral" | "danger" | "safe";
}) {
  const tone =
    variant === "danger"
      ? "text-[#FF4444]"
      : variant === "safe"
        ? "text-[#22C55E]"
        : "text-[#F5F5F5]";
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-xs font-medium uppercase tracking-wide text-[#888888]">
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className={`font-mono text-3xl font-semibold ${tone}`}>{value}</div>
        {hint && <p className="mt-2 text-xs text-[#666666]">{hint}</p>}
      </CardContent>
    </Card>
  );
}
