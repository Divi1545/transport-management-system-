import { startOfDay, subDays } from "date-fns";
import { fromZonedTime, toZonedTime } from "date-fns-tz";

export const LK_TZ = "Asia/Colombo";

export function formatDateTime(d: Date) {
  return d.toLocaleString("en-LK", { timeZone: LK_TZ });
}

export function startOfDayColombo(d = new Date()) {
  const zoned = toZonedTime(d, LK_TZ);
  return fromZonedTime(startOfDay(zoned), LK_TZ);
}

export function rollingWeekStart() {
  return subDays(new Date(), 7);
}
