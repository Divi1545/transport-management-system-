"use client";

import { Fragment, useMemo, useState, useTransition } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ChevronDown, ChevronRight } from "lucide-react";
import {
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import { acknowledgeAlert, updateAlertNotes } from "@/app/actions/alerts";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";

export type AlertRow = {
  id: string;
  plateNumber: string;
  driverName: string | null;
  severity: string;
  fuelMissing: number;
  fuelAtEngineOff: number;
  fuelAtEngineOn: number;
  engineOffTime: string;
  engineOnTime: string;
  acknowledged: boolean;
  notes: string | null;
  aiExplanation: string | null;
  readings: { t: string; fuel: number }[];
  lat: number | null;
  lon: number | null;
};

function severityVariant(s: string): "high" | "medium" | "low" | "default" {
  if (s === "HIGH") return "high";
  if (s === "MEDIUM") return "medium";
  if (s === "LOW") return "low";
  return "default";
}

export function AlertTable({ alerts }: { alerts: AlertRow[] }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const chartData = useMemo(() => {
    const map = new Map<string, { t: string; fuel: number }[]>();
    for (const a of alerts) {
      map.set(
        a.id,
        a.readings.map((r) => ({ t: formatDateTime(new Date(r.t)), fuel: r.fuel }))
      );
    }
    return map;
  }, [alerts]);

  return (
    <div className="overflow-x-auto rounded-lg border border-[#2A2A2A]">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-8" />
            <TableHead>Time</TableHead>
            <TableHead>Vehicle</TableHead>
            <TableHead>Severity</TableHead>
            <TableHead>Δ fuel</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {alerts.length === 0 && (
            <TableRow>
              <TableCell colSpan={7} className="text-center text-[#888888]">
                No alerts match these filters.
              </TableCell>
            </TableRow>
          )}
          {alerts.map((a) => {
            const open = openId === a.id;
            return (
              <Fragment key={a.id}>
                <TableRow
                  className={cn(
                    !a.acknowledged && a.severity === "HIGH" && "animate-alert-pulse"
                  )}
                >
                  <TableCell>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => setOpenId(open ? null : a.id)}
                    >
                      {open ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                    </Button>
                  </TableCell>
                  <TableCell className="font-mono text-xs text-[#CCCCCC]">
                    {formatDateTime(new Date(a.engineOffTime))}
                  </TableCell>
                  <TableCell>
                    <div className="font-semibold">{a.plateNumber}</div>
                    <div className="text-xs text-[#888888]">{a.driverName ?? "Unknown"}</div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={severityVariant(a.severity)}>{a.severity}</Badge>
                  </TableCell>
                  <TableCell className="font-mono text-sm">{a.fuelMissing.toFixed(1)}L</TableCell>
                  <TableCell>
                    {a.acknowledged ? (
                      <span className="text-xs text-[#22C55E]">Acknowledged</span>
                    ) : (
                      <span className="text-xs text-[#F59E0B]">Open</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    {!a.acknowledged && (
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={pending}
                        onClick={() => start(() => acknowledgeAlert(a.id))}
                      >
                        Acknowledge
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
                {open && (
                  <TableRow key={`${a.id}-detail`} className="hover:bg-transparent">
                    <TableCell colSpan={7} className="p-0">
                      <div className="space-y-4 border-t border-[#2A2A2A] bg-[#0F0F0F] p-4">
                        <div className="grid gap-4 lg:grid-cols-2">
                          <div className="h-56 rounded-md border border-[#2A2A2A] bg-[#111111] p-2">
                            <div className="mb-2 text-xs text-[#888888]">Fuel window</div>
                            <div className="h-44">
                              <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={chartData.get(a.id) ?? []}>
                                  <CartesianGrid stroke="#2A2A2A" strokeDasharray="3 3" />
                                  <XAxis dataKey="t" hide />
                                  <YAxis stroke="#888888" fontSize={11} domain={["auto", "auto"]} />
                                  <Tooltip
                                    contentStyle={{
                                      background: "#111111",
                                      border: "1px solid #2A2A2A",
                                      color: "#F5F5F5",
                                    }}
                                  />
                                  <Line type="monotone" dataKey="fuel" stroke="#FF4444" dot={false} />
                                </LineChart>
                              </ResponsiveContainer>
                            </div>
                          </div>
                          <div className="space-y-3 text-sm">
                            {a.aiExplanation && (
                              <div className="border-l-2 border-blue-500/40 pl-3">
                                <p className="mb-1 text-[10px] uppercase tracking-wide text-[#888888]">
                                  🤖 AI Analysis
                                </p>
                                <p className="text-xs italic text-[#CCCCCC]">{a.aiExplanation}</p>
                              </div>
                            )}
                            <div>
                              <div className="text-xs uppercase text-[#888888]">Map</div>
                              {a.lat != null && a.lon != null ? (
                                <a
                                  className="text-[#FF4444] underline"
                                  href={`https://www.google.com/maps?q=${a.lat},${a.lon}`}
                                  target="_blank"
                                  rel="noreferrer"
                                >
                                  Open pinned location
                                </a>
                              ) : (
                                <span className="text-[#888888]">No GPS sample at engine-off.</span>
                              )}
                            </div>
                            <div className="grid gap-2">
                              <div className="text-xs uppercase text-[#888888]">Notes</div>
                              <form
                                action={async (fd) => {
                                  const notes = fd.get("notes")?.toString() ?? "";
                                  await updateAlertNotes(a.id, notes);
                                }}
                                className="flex flex-col gap-2 sm:flex-row"
                              >
                                <Input name="notes" defaultValue={a.notes ?? ""} placeholder="Investigation notes" />
                                <Button type="submit" variant="secondary" size="sm" className="sm:w-28">
                                  Save
                                </Button>
                              </form>
                            </div>
                          </div>
                        </div>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </Fragment>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
