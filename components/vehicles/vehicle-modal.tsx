"use client";

import { useEffect, useState, useTransition } from "react";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createVehicle, updateVehicle, type VehicleForm } from "@/app/actions/vehicles";

export type VehicleModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "create" | "edit";
  initial?: {
    id: string;
    wialonUnitId: string;
    plateNumber: string;
    model: string;
    driverName: string | null;
  };
};

export function VehicleModal({ open, onOpenChange, mode, initial }: VehicleModalProps) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<VehicleForm>({
    wialonUnitId: initial?.wialonUnitId ?? "",
    plateNumber: initial?.plateNumber ?? "",
    model: initial?.model ?? "",
    driverName: initial?.driverName ?? "",
  });

  useEffect(() => {
    if (!open) return;
    setForm({
      wialonUnitId: initial?.wialonUnitId ?? "",
      plateNumber: initial?.plateNumber ?? "",
      model: initial?.model ?? "",
      driverName: initial?.driverName ?? "",
    });
    setError(null);
  }, [open, initial]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{mode === "create" ? "Add vehicle" : "Edit vehicle"}</DialogTitle>
        </DialogHeader>
        <div className="grid gap-4 py-2">
          <div className="grid gap-2">
            <Label htmlFor="wialon">Wialon unit ID</Label>
            <Input
              id="wialon"
              value={form.wialonUnitId}
              onChange={(e) => setForm((f) => ({ ...f, wialonUnitId: e.target.value }))}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="plate">Plate number</Label>
            <Input
              id="plate"
              value={form.plateNumber}
              onChange={(e) => setForm((f) => ({ ...f, plateNumber: e.target.value }))}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="model">Model</Label>
            <Input
              id="model"
              value={form.model}
              onChange={(e) => setForm((f) => ({ ...f, model: e.target.value }))}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="driver">Driver name</Label>
            <Input
              id="driver"
              value={form.driverName ?? ""}
              onChange={(e) => setForm((f) => ({ ...f, driverName: e.target.value }))}
            />
          </div>
          {error && <p className="text-sm text-[#FF4444]">{error}</p>}
        </div>
        <DialogFooter>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            disabled={pending}
            onClick={() =>
              start(async () => {
                try {
                  if (!form.wialonUnitId || !form.plateNumber || !form.model) {
                    setError("Unit ID, plate, and model are required.");
                    return;
                  }
                  if (mode === "create") await createVehicle(form);
                  else if (initial) await updateVehicle(initial.id, form);
                  onOpenChange(false);
                } catch (e) {
                  setError(e instanceof Error ? e.message : "Failed to save");
                }
              })
            }
          >
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
