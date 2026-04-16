"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { VehicleModal } from "@/components/vehicles/vehicle-modal";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { updateVehicle } from "@/app/actions/vehicles";
import { Badge } from "@/components/ui/badge";

export type VehicleRow = {
  id: string;
  wialonUnitId: string;
  plateNumber: string;
  model: string;
  driverName: string | null;
  isActive: boolean;
};

export function VehiclesClient({ vehicles }: { vehicles: VehicleRow[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"create" | "edit">("create");
  const [editing, setEditing] = useState<VehicleRow | undefined>();

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button
          onClick={() => {
            setMode("create");
            setEditing(undefined);
            setOpen(true);
          }}
        >
          Add vehicle
        </Button>
      </div>
      <div className="overflow-x-auto rounded-lg border border-[#2A2A2A]">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Plate</TableHead>
              <TableHead>Model</TableHead>
              <TableHead>Driver</TableHead>
              <TableHead>Wialon ID</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {vehicles.map((v) => (
              <TableRow key={v.id}>
                <TableCell className="font-semibold">{v.plateNumber}</TableCell>
                <TableCell>{v.model}</TableCell>
                <TableCell>{v.driverName ?? "—"}</TableCell>
                <TableCell className="font-mono text-xs">{v.wialonUnitId}</TableCell>
                <TableCell>
                  {v.isActive ? (
                    <Badge variant="success">Active</Badge>
                  ) : (
                    <Badge>Inactive</Badge>
                  )}
                </TableCell>
                <TableCell className="text-right space-x-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      setMode("edit");
                      setEditing(v);
                      setOpen(true);
                    }}
                  >
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={async () => {
                      await updateVehicle(v.id, { isActive: !v.isActive });
                      router.refresh();
                    }}
                  >
                    {v.isActive ? "Deactivate" : "Activate"}
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <VehicleModal
        open={open}
        onOpenChange={setOpen}
        mode={mode}
        initial={editing}
      />
    </div>
  );
}
