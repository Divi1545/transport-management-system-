function getBotToken(override?: string | null) {
  const t = (override && override.trim()) || process.env.TELEGRAM_BOT_TOKEN;
  if (!t) throw new Error("TELEGRAM_BOT_TOKEN is not set");
  return t;
}

function getChatId(override?: string | null) {
  const c = (override && override.trim()) || process.env.TELEGRAM_CHAT_ID;
  if (!c) throw new Error("TELEGRAM_CHAT_ID is not set");
  return c;
}

export async function sendFraudAlert(
  alert: {
    plateNumber: string;
    driverName?: string | null;
    fuelMissing: number;
    fuelAtEngineOff: number;
    fuelAtEngineOn: number;
    engineOffTime: Date;
    engineOnTime: Date;
    severity: string;
    deviation: number;
    aiExplanation?: string;
  },
  overrides?: { botToken?: string | null; chatId?: string | null }
) {
  const BOT_TOKEN = getBotToken(overrides?.botToken);
  const CHAT_ID = getChatId(overrides?.chatId);
  const severityEmoji =
    alert.severity === "HIGH"
      ? "🚨"
      : alert.severity === "MEDIUM"
        ? "⚠️"
        : "🔔";

  const aiSection = alert.aiExplanation
    ? `\n\n🤖 <b>AI Analysis:</b>\n${escapeHtml(alert.aiExplanation)}`
    : "";

  const msg = `${severityEmoji} <b>FUEL FRAUD ALERT</b>

🚛 Vehicle: ${escapeHtml(alert.plateNumber)}
👤 Driver: ${escapeHtml(alert.driverName ?? "Unknown")}
📉 Fuel Missing: <b>${alert.fuelMissing.toFixed(1)}L</b>
📊 Engine OFF level: ${alert.fuelAtEngineOff.toFixed(1)}L
📊 Engine ON level: ${alert.fuelAtEngineOn.toFixed(1)}L
🕐 Parked from: ${escapeHtml(
    alert.engineOffTime.toLocaleString("en-LK", { timeZone: "Asia/Colombo" })
  )}
🕐 Started at: ${escapeHtml(
    alert.engineOnTime.toLocaleString("en-LK", { timeZone: "Asia/Colombo" })
  )}
⚡ Severity: ${escapeHtml(alert.severity)} (${alert.deviation.toFixed(1)}σ deviation)${aiSection}

Action required — investigate immediately.`;

  const res = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: CHAT_ID,
      text: msg,
      parse_mode: "HTML",
    }),
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Telegram send failed: ${res.status} ${body}`);
  }
}

export async function sendDailySummary(
  summaryText: string,
  overrides?: { botToken?: string | null; chatId?: string | null }
) {
  const BOT_TOKEN = getBotToken(overrides?.botToken);
  const CHAT_ID = getChatId(overrides?.chatId);

  const res = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: CHAT_ID,
      text: summaryText,
      parse_mode: "HTML",
    }),
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Telegram daily summary failed: ${res.status} ${body}`);
  }
}

function escapeHtml(text: string) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}
