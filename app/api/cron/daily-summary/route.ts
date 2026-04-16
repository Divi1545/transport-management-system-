import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateDailyFleetSummary } from "@/lib/ai-agent";
import { sendDailySummary } from "@/lib/telegram";

export const maxDuration = 60;

export async function GET(req: Request) {
  const authHeader = req.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);

  const dateLabel = now.toLocaleDateString("en-LK", {
    timeZone: "Asia/Colombo",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const appSettings = await prisma.appSettings.findUnique({ where: { id: "default" } });

  const allTrucks = await prisma.vehicle.findMany({ where: { isActive: true } });

  const recentAlerts = await prisma.fraudAlert.findMany({
    where: { alertedAt: { gte: yesterday } },
    include: { vehicle: true },
  });

  // Group alerts by vehicle
  const alertsByVehicle = new Map<string, typeof recentAlerts>();
  for (const alert of recentAlerts) {
    const existing = alertsByVehicle.get(alert.vehicleId) ?? [];
    existing.push(alert);
    alertsByVehicle.set(alert.vehicleId, existing);
  }

  const trucksWithAlerts = Array.from(alertsByVehicle.entries()).map(
    ([vehicleId, alerts]) => {
      const truck = allTrucks.find((t) => t.id === vehicleId)!;
      return {
        plateNumber: truck.plateNumber,
        driverName: truck.driverName,
        alertCount: alerts.length,
        totalFuelMissing: alerts.reduce((sum, a) => sum + a.fuelMissing, 0),
        severities: Array.from(new Set(alerts.map((a) => a.severity))),
      };
    }
  );

  const trucksWithAlertIds = new Set(alertsByVehicle.keys());
  const recentReadingCutoff = new Date(now.getTime() - 26 * 60 * 60 * 1000);

  const cleanTrucks: { plateNumber: string; driverName: string | null }[] = [];
  const trucksOffline: { plateNumber: string; lastSeenHoursAgo: number }[] = [];

  for (const truck of allTrucks) {
    const latestReading = await prisma.fuelReading.findFirst({
      where: { vehicleId: truck.id },
      orderBy: { timestamp: "desc" },
    });

    if (!latestReading || latestReading.timestamp < recentReadingCutoff) {
      const hoursAgo = latestReading
        ? Math.round((now.getTime() - latestReading.timestamp.getTime()) / 3600000)
        : 999;
      trucksOffline.push({ plateNumber: truck.plateNumber, lastSeenHoursAgo: hoursAgo });
    } else if (!trucksWithAlertIds.has(truck.id)) {
      cleanTrucks.push({ plateNumber: truck.plateNumber, driverName: truck.driverName });
    }
  }

  const weekStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const prevWeekStart = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);

  const [alertsThisWeek, alertsLastWeek] = await Promise.all([
    prisma.fraudAlert.count({ where: { alertedAt: { gte: weekStart } } }),
    prisma.fraudAlert.count({ where: { alertedAt: { gte: prevWeekStart, lt: weekStart } } }),
  ]);

  const summaryText = await generateDailyFleetSummary({
    date: dateLabel,
    totalTrucks: allTrucks.length,
    trucksWithAlerts,
    cleanTrucks,
    trucksOffline,
    weeklyTrend: { alertsThisWeek, alertsLastWeek },
  });

  await sendDailySummary(summaryText, {
    botToken: appSettings?.telegramBotToken,
    chatId: appSettings?.telegramChatId,
  });

  await prisma.syncLog.create({
    data: {
      status: "SUCCESS",
      vehicleCount: allTrucks.length,
      readingCount: 0,
      alertCount: 0,
      errorMessage: "Daily AI summary sent",
    },
  });

  return NextResponse.json({ ok: true, date: dateLabel });
}
