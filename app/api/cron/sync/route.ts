import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { wialonLogin, getUnitMessages } from "@/lib/wialon";
import {
  parseWialonMessage,
  isAnomalous,
  resolveSigmaThresholds,
} from "@/lib/fraud-detection";
import { updateBaseline } from "@/lib/baseline";
import { sendFraudAlert } from "@/lib/telegram";
import { prisma } from "@/lib/prisma";

export const maxDuration = 60;

export async function GET(req: Request) {
  const authHeader = req.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = Math.floor(Date.now() / 1000);
  const from = now - 15 * 60;

  try {
    const appSettings = await prisma.appSettings.findUnique({ where: { id: "default" } });
    const sid = await wialonLogin(appSettings?.wialonToken);
    const vehicles = await prisma.vehicle.findMany({ where: { isActive: true } });

    let totalReadings = 0;
    let totalAlerts = 0;

    for (const vehicle of vehicles) {
      const unitId = parseInt(vehicle.wialonUnitId, 10);
      if (Number.isNaN(unitId)) continue;

      const messages = await getUnitMessages(sid, unitId, from, now);

      const parsed = messages.map((m) => parseWialonMessage(m));
      const readings = parsed.filter((r) => r.fuelLevel !== null && r.ts > 0);

      for (const r of readings) {
        const ts = new Date(r.ts * 1000);
        const exists = await prisma.fuelReading.findFirst({
          where: { vehicleId: vehicle.id, timestamp: ts },
        });
        if (exists) continue;
        await prisma.fuelReading.create({
          data: {
            vehicleId: vehicle.id,
            timestamp: ts,
            fuelLevel: r.fuelLevel!,
            engineOn: r.engineOn,
            latitude: r.lat || null,
            longitude: r.lon || null,
            speed: r.speed,
          },
        });
        totalReadings++;
      }

      const recentReadings = await prisma.fuelReading.findMany({
        where: { vehicleId: vehicle.id },
        orderBy: { timestamp: "asc" },
        take: 200,
      });

      const thresholds = resolveSigmaThresholds(vehicle);

      for (let i = 1; i < recentReadings.length; i++) {
        const prev = recentReadings[i - 1];
        const curr = recentReadings[i];
        if (!prev.engineOn && curr.engineOn) {
          const drop = prev.fuelLevel - curr.fuelLevel;
          if (drop <= 0) continue;

          const baseline = await prisma.vehicleBaseline.findUnique({
            where: { vehicleId: vehicle.id },
          });
          const baselineInput = baseline ?? {
            meanDrop: drop,
            stdDev: 0,
            sampleCount: 0,
          };

          const { anomalous, deviation, severity } = baseline
            ? isAnomalous(drop, baseline, thresholds)
            : drop > 15
              ? { anomalous: true, deviation: 99, severity: "HIGH" }
              : isAnomalous(drop, { ...baselineInput, sampleCount: 0 }, thresholds);

          if (!anomalous) {
            await updateBaseline(vehicle.id, drop);
          }

          if (anomalous) {
            try {
              const fraudAlert = await prisma.fraudAlert.create({
                data: {
                  vehicleId: vehicle.id,
                  engineOffTime: prev.timestamp,
                  engineOnTime: curr.timestamp,
                  fuelAtEngineOff: prev.fuelLevel,
                  fuelAtEngineOn: curr.fuelLevel,
                  fuelMissing: drop,
                  expectedDrop: baseline?.meanDrop ?? baselineInput.meanDrop,
                  deviation,
                  severity,
                },
              });

              await sendFraudAlert(
                {
                  plateNumber: vehicle.plateNumber,
                  driverName: vehicle.driverName,
                  fuelMissing: drop,
                  fuelAtEngineOff: prev.fuelLevel,
                  fuelAtEngineOn: curr.fuelLevel,
                  engineOffTime: prev.timestamp,
                  engineOnTime: curr.timestamp,
                  severity,
                  deviation,
                },
                {
                  botToken: appSettings?.telegramBotToken,
                  chatId: appSettings?.telegramChatId,
                }
              );

              await prisma.fraudAlert.update({
                where: { id: fraudAlert.id },
                data: { telegramSent: true },
              });
              totalAlerts++;
            } catch (e) {
              if (
                e instanceof Prisma.PrismaClientKnownRequestError &&
                e.code === "P2002"
              ) {
                continue;
              }
              throw e;
            }
          }
        }
      }
    }

    await prisma.syncLog.create({
      data: {
        status: "SUCCESS",
        vehicleCount: vehicles.length,
        readingCount: totalReadings,
        alertCount: totalAlerts,
      },
    });

    return NextResponse.json({
      ok: true,
      vehicles: vehicles.length,
      readings: totalReadings,
      alerts: totalAlerts,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    await prisma.syncLog.create({
      data: {
        status: "FAILED",
        vehicleCount: 0,
        readingCount: 0,
        alertCount: 0,
        errorMessage: message,
      },
    });
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
