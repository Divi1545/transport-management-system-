"use client";

import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDateTime } from "@/lib/format";

export type VehicleSeries = {
  id: string;
  plateNumber: string;
  readings: { t: string; fuel: number }[];
  alertsByWeek: { week: string; count: number }[];
};

export function AnalyticsCharts({
  vehicles,
  topFraud,
}: {
  vehicles: VehicleSeries[];
  topFraud: { plateNumber: string; count: number }[];
}) {
  const [tab, setTab] = useState(vehicles[0]?.id ?? "");

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Top vehicles by alerts (30d)</CardTitle>
        </CardHeader>
        <CardContent className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={topFraud}>
              <CartesianGrid stroke="#2A2A2A" strokeDasharray="3 3" />
              <XAxis dataKey="plateNumber" stroke="#888888" fontSize={11} />
              <YAxis stroke="#888888" fontSize={11} allowDecimals={false} />
              <Tooltip
                contentStyle={{
                  background: "#111111",
                  border: "1px solid #2A2A2A",
                  color: "#F5F5F5",
                }}
              />
              <Bar dataKey="count" fill="#FF4444" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="flex flex-wrap gap-1">
          {vehicles.map((v) => (
            <TabsTrigger key={v.id} value={v.id}>
              {v.plateNumber}
            </TabsTrigger>
          ))}
        </TabsList>

        {vehicles.map((v) => (
          <TabsContent key={v.id} value={v.id} className="space-y-4">
            <FuelCard readings={v.readings} />
            <Card>
              <CardHeader>
                <CardTitle>Alert frequency</CardTitle>
              </CardHeader>
              <CardContent className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={v.alertsByWeek}>
                    <CartesianGrid stroke="#2A2A2A" strokeDasharray="3 3" />
                    <XAxis dataKey="week" stroke="#888888" fontSize={11} />
                    <YAxis stroke="#888888" fontSize={11} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{
                        background: "#111111",
                        border: "1px solid #2A2A2A",
                        color: "#F5F5F5",
                      }}
                    />
                    <Bar dataKey="count" fill="#F59E0B" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>km / L trend</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-[#888888]">
                Trip distance telemetry is not wired in V1. When odometer messages are available,
                this panel will chart efficiency.
              </CardContent>
            </Card>
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}

function FuelCard({ readings }: { readings: { t: string; fuel: number }[] }) {
  const data = useMemo(
    () =>
      readings.map((r) => ({
        label: formatDateTime(new Date(r.t)),
        fuel: r.fuel,
      })),
    [readings]
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>Fuel level</CardTitle>
      </CardHeader>
      <CardContent className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data}>
            <CartesianGrid stroke="#2A2A2A" strokeDasharray="3 3" />
            <XAxis dataKey="label" hide />
            <YAxis stroke="#888888" fontSize={11} domain={["auto", "auto"]} />
            <Tooltip
              contentStyle={{
                background: "#111111",
                border: "1px solid #2A2A2A",
                color: "#F5F5F5",
              }}
            />
            <Line type="monotone" dataKey="fuel" stroke="#22C55E" dot={false} strokeWidth={2} />
          </LineChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
