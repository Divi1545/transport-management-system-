import Anthropic from "@anthropic-ai/sdk";

function getClient() {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new Error("ANTHROPIC_API_KEY is not set");
  return new Anthropic({ apiKey });
}

const MODEL = "claude-sonnet-4-20250514";

// ─────────────────────────────────────────────────────────────────
// AGENT 1: Fraud Explanation
// Called immediately after the stats engine flags an anomaly.
// Returns a plain-English explanation included in the Telegram alert.
// ─────────────────────────────────────────────────────────────────
export async function explainFraudEvent(params: {
  plateNumber: string;
  driverName: string | null;
  fuelAtEngineOff: number;
  fuelAtEngineOn: number;
  fuelMissing: number;
  expectedDrop: number;
  deviation: number;
  severity: string;
  engineOffTime: Date;
  engineOnTime: Date;
  parkDurationMinutes: number;
  truckBaseline: { meanDrop: number; stdDev: number; sampleCount: number };
  recentAlertCount: number;
}): Promise<string> {
  const client = getClient();

  const prompt = `You are a fleet fraud analyst for a refrigerated trucking company in Sri Lanka.

A fuel anomaly has been detected by the monitoring system. Analyse this event and write a SHORT, clear explanation (3–5 sentences max) that:
1. States what happened in plain language
2. Explains why this looks suspicious vs normal fuel loss
3. Gives the most likely explanation (siphoning, leakage, sensor error, etc.)
4. Recommends one immediate action for the fleet manager

Event data:
- Truck: ${params.plateNumber}
- Driver: ${params.driverName ?? "Unknown"}
- Fuel when engine turned OFF: ${params.fuelAtEngineOff.toFixed(1)}L
- Fuel when engine turned ON: ${params.fuelAtEngineOn.toFixed(1)}L
- Fuel missing: ${params.fuelMissing.toFixed(1)}L
- Expected normal drop for this truck: ${params.expectedDrop.toFixed(1)}L (±${params.truckBaseline.stdDev.toFixed(1)}L)
- Statistical deviation: ${params.deviation.toFixed(1)} standard deviations above normal
- Severity: ${params.severity}
- Truck was parked for: ${params.parkDurationMinutes} minutes
- Engine OFF at: ${params.engineOffTime.toLocaleString("en-LK", { timeZone: "Asia/Colombo" })}
- Engine ON at: ${params.engineOnTime.toLocaleString("en-LK", { timeZone: "Asia/Colombo" })}
- This truck has had ${params.recentAlertCount} fraud alert(s) in the last 7 days

This truck's baseline is built from ${params.truckBaseline.sampleCount} engine-off events.

Write only the explanation — no headers, no bullet points, no preamble. Plain paragraph, 3–5 sentences.`;

  const message = await client.messages.create({
    model: MODEL,
    max_tokens: 300,
    messages: [{ role: "user", content: prompt }],
  });

  const content = message.content[0];
  return content.type === "text" ? content.text.trim() : "AI analysis unavailable.";
}

// ─────────────────────────────────────────────────────────────────
// AGENT 2: Daily Fleet Summary
// Called every morning at 7:00 AM Colombo time (01:30 UTC).
// Reviews last 24h across all trucks, returns a Telegram-ready summary.
// ─────────────────────────────────────────────────────────────────
export async function generateDailyFleetSummary(params: {
  date: string;
  totalTrucks: number;
  trucksWithAlerts: Array<{
    plateNumber: string;
    driverName: string | null;
    alertCount: number;
    totalFuelMissing: number;
    severities: string[];
  }>;
  cleanTrucks: Array<{
    plateNumber: string;
    driverName: string | null;
  }>;
  trucksOffline: Array<{
    plateNumber: string;
    lastSeenHoursAgo: number;
  }>;
  weeklyTrend: {
    alertsThisWeek: number;
    alertsLastWeek: number;
  };
}): Promise<string> {
  const client = getClient();

  const prompt = `You are a fleet operations AI for a refrigerated trucking company in Sri Lanka.
Write a daily morning fleet briefing for the fleet manager. This will be sent as a Telegram message.

Today: ${params.date}
Total trucks in fleet: ${params.totalTrucks}

LAST 24 HOURS:
Trucks with fraud alerts: ${params.trucksWithAlerts.length}
${
  params.trucksWithAlerts.length > 0
    ? params.trucksWithAlerts
        .map(
          (t) =>
            `  - ${t.plateNumber} (${t.driverName ?? "Unknown"}): ${t.alertCount} alert(s), ${t.totalFuelMissing.toFixed(1)}L missing, severity: ${t.severities.join(", ")}`
        )
        .join("\n")
    : "  None"
}

Clean trucks (no alerts): ${params.cleanTrucks.length}
${params.cleanTrucks.map((t) => `  - ${t.plateNumber} (${t.driverName ?? "Unknown"})`).join("\n") || "  None"}

Trucks offline (no data received):
${
  params.trucksOffline.length > 0
    ? params.trucksOffline
        .map((t) => `  - ${t.plateNumber}: last seen ${t.lastSeenHoursAgo}h ago`)
        .join("\n")
    : "  None"
}

Weekly trend: ${params.weeklyTrend.alertsThisWeek} alerts this week vs ${params.weeklyTrend.alertsLastWeek} last week.

Write a Telegram-formatted briefing with these sections using emoji headers:
📊 Fleet Status (1–2 sentences)
🚨 Alerts Today (list problematic trucks, or "All clear" if none)
✅ Clean Trucks (brief)
⚠️ Offline Trucks (if any, otherwise skip this section)
📈 Trend (one sentence on week-over-week)
🎯 Action Items (1–3 bullet points for the manager, most urgent first)

Keep it concise. Fleet managers read this on their phone. Max 200 words total.`;

  const message = await client.messages.create({
    model: MODEL,
    max_tokens: 400,
    messages: [{ role: "user", content: prompt }],
  });

  const content = message.content[0];
  return content.type === "text" ? content.text.trim() : "Daily summary unavailable.";
}
