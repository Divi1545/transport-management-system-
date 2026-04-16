/**
 * Pure fraud-detection helpers (no database access).
 * Baseline persistence lives in `lib/baseline.ts` and is called from the cron route.
 */

export type ParsedReading = {
  fuelLevel: number | null;
  engineOn: boolean;
  ts: number;
  lat: number;
  lon: number;
  speed: number;
};

export function parseWialonMessage(msg: Record<string, unknown>): ParsedReading {
  const params = (msg.p as Record<string, unknown>) ?? {};
  const rawFuel = params.fuel_level ?? params.fuel;
  const fuelLevel =
    typeof rawFuel === "number"
      ? rawFuel
      : typeof rawFuel === "string"
        ? parseFloat(rawFuel)
        : null;
  const ign = params.engine_ignition_status;
  const engineOn =
    ign === 1 || ign === true || (typeof msg.spd === "number" && msg.spd > 0);
  const pos = msg.pos as { y?: number; x?: number } | undefined;
  return {
    fuelLevel: Number.isFinite(fuelLevel as number) ? (fuelLevel as number) : null,
    engineOn,
    ts: typeof msg.t === "number" ? msg.t : 0,
    lat: pos?.y ?? 0,
    lon: pos?.x ?? 0,
    speed: typeof msg.spd === "number" ? msg.spd : 0,
  };
}

export type BaselineInput = {
  meanDrop: number;
  stdDev: number;
  sampleCount: number;
};

export type SigmaThresholds = {
  high: number;
  medium: number;
  low: number;
};

const DEFAULT_THRESHOLDS: SigmaThresholds = { high: 4, medium: 2.5, low: 2 };

export function resolveSigmaThresholds(vehicle?: {
  sigmaHighOverride?: number | null;
  sigmaMediumOverride?: number | null;
  sigmaLowOverride?: number | null;
} | null): SigmaThresholds {
  if (!vehicle) return DEFAULT_THRESHOLDS;
  return {
    high: vehicle.sigmaHighOverride ?? DEFAULT_THRESHOLDS.high,
    medium: vehicle.sigmaMediumOverride ?? DEFAULT_THRESHOLDS.medium,
    low: vehicle.sigmaLowOverride ?? DEFAULT_THRESHOLDS.low,
  };
}

export function isAnomalous(
  drop: number,
  baseline: BaselineInput,
  thresholds: SigmaThresholds = DEFAULT_THRESHOLDS
): { anomalous: boolean; deviation: number; severity: string } {
  if (baseline.sampleCount < 10) {
    if (drop > 15) return { anomalous: true, deviation: 99, severity: "HIGH" };
    return { anomalous: false, deviation: 0, severity: "NONE" };
  }
  const stdDevToUse = baseline.stdDev < 0.5 ? 0.5 : baseline.stdDev;
  const deviation = (drop - baseline.meanDrop) / stdDevToUse;
  if (deviation >= thresholds.high)
    return { anomalous: true, deviation, severity: "HIGH" };
  if (deviation >= thresholds.medium)
    return { anomalous: true, deviation, severity: "MEDIUM" };
  if (deviation >= thresholds.low)
    return { anomalous: true, deviation, severity: "LOW" };
  return { anomalous: false, deviation, severity: "NONE" };
}
