"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { acknowledgeAlert } from "@/app/actions/alerts";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";

export type AlertFeedItem = {
  id: string;
  plateNumber: string;
  driverName: string | null;
  fuelMissing: number;
  severity: string;
  alertedAt: Date;
  acknowledged: boolean;
};

function severityVariant(s: string): "high" | "medium" | "low" | "default" {
  if (s === "HIGH") return "high";
  if (s === "MEDIUM") return "medium";
  if (s === "LOW") return "low";
  return "default";
}

export function AlertFeed({ alerts }: { alerts: AlertFeedItem[] }) {
  return (
    <div className="space-y-2">
      {alerts.length === 0 && (
        <p className="text-sm text-[#888888]">No alerts recorded yet.</p>
      )}
      {alerts.map((a) => (
        <div
          key={a.id}
          className={cn(
            "flex flex-col gap-2 rounded-lg border border-[#2A2A2A] bg-[#111111] p-4 sm:flex-row sm:items-center sm:justify-between",
            !a.acknowledged && a.severity === "HIGH" && "animate-alert-pulse border-[#FF4444]/40"
          )}
        >
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-sm text-[#F5F5F5]">{a.plateNumber}</span>
              <Badge variant={severityVariant(a.severity)}>{a.severity}</Badge>
            </div>
            <div className="mt-1 text-xs text-[#888888]">
              {a.driverName ?? "Unknown driver"} ·{" "}
              <span className="font-mono text-[#F5F5F5]">{a.fuelMissing.toFixed(1)}L</span>{" "}
              missing
            </div>
            <div className="mt-1 font-mono text-[11px] text-[#666666]">
              {formatDateTime(new Date(a.alertedAt))}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {a.acknowledged ? (
              <span className="text-xs text-[#22C55E]">Acknowledged</span>
            ) : (
              <Button
                size="sm"
                variant="secondary"
                onClick={async () => {
                  await acknowledgeAlert(a.id);
                }}
              >
                Acknowledge
              </Button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
