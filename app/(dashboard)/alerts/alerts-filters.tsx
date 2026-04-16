"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function AlertsFilters({ vehicles }: { vehicles: { id: string; plateNumber: string }[] }) {
  const router = useRouter();
  const sp = useSearchParams();

  return (
    <form
      className="grid gap-4 rounded-lg border border-[#2A2A2A] bg-[#111111] p-4 md:grid-cols-6"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        const params = new URLSearchParams();
        const vehicle = fd.get("vehicle")?.toString();
        const severity = fd.get("severity")?.toString();
        const status = fd.get("status")?.toString();
        const from = fd.get("from")?.toString();
        const to = fd.get("to")?.toString();
        if (vehicle && vehicle !== "all") params.set("vehicle", vehicle);
        if (severity && severity !== "all") params.set("severity", severity);
        if (status && status !== "all") params.set("status", status);
        if (from) params.set("from", from);
        if (to) params.set("to", to);
        router.push(`/alerts?${params.toString()}`);
      }}
    >
      <div className="grid gap-2">
        <Label htmlFor="vehicle">Vehicle</Label>
        <select
          id="vehicle"
          name="vehicle"
          defaultValue={sp.get("vehicle") ?? "all"}
          className="h-10 rounded-md border border-[#2A2A2A] bg-[#111111] px-3 text-sm text-[#F5F5F5]"
        >
          <option value="all">All vehicles</option>
          {vehicles.map((v) => (
            <option key={v.id} value={v.id}>
              {v.plateNumber}
            </option>
          ))}
        </select>
      </div>
      <div className="grid gap-2">
        <Label htmlFor="severity">Severity</Label>
        <select
          id="severity"
          name="severity"
          defaultValue={sp.get("severity") ?? "all"}
          className="h-10 rounded-md border border-[#2A2A2A] bg-[#111111] px-3 text-sm text-[#F5F5F5]"
        >
          <option value="all">All</option>
          <option value="HIGH">HIGH</option>
          <option value="MEDIUM">MEDIUM</option>
          <option value="LOW">LOW</option>
        </select>
      </div>
      <div className="grid gap-2">
        <Label htmlFor="status">Status</Label>
        <select
          id="status"
          name="status"
          defaultValue={sp.get("status") ?? "all"}
          className="h-10 rounded-md border border-[#2A2A2A] bg-[#111111] px-3 text-sm text-[#F5F5F5]"
        >
          <option value="all">All</option>
          <option value="open">Open</option>
          <option value="ack">Acknowledged</option>
        </select>
      </div>
      <div className="grid gap-2">
        <Label htmlFor="from">From</Label>
        <Input id="from" name="from" type="date" defaultValue={sp.get("from") ?? ""} />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="to">To</Label>
        <Input id="to" name="to" type="date" defaultValue={sp.get("to") ?? ""} />
      </div>
      <div className="flex items-end">
        <Button type="submit" variant="secondary" className="w-full md:w-auto">
          Apply
        </Button>
      </div>
    </form>
  );
}
