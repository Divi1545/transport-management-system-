import { prisma } from "@/lib/prisma";
import { Topbar } from "@/components/layout/topbar";
import { VehiclesClient } from "./vehicles-client";

export default async function VehiclesPage() {
  const vehicles = await prisma.vehicle.findMany({ orderBy: { plateNumber: "asc" } });
  return (
    <>
      <Topbar title="Vehicle registry" />
      <main className="flex-1 space-y-6 p-6">
        <p className="text-sm text-[#888888]">
          Register each refrigerated unit with its Wialon ID. Fuel ingestion runs only for active
          trucks.
        </p>
        <VehiclesClient
          vehicles={vehicles.map((v) => ({
            id: v.id,
            wialonUnitId: v.wialonUnitId,
            plateNumber: v.plateNumber,
            model: v.model,
            driverName: v.driverName,
            isActive: v.isActive,
          }))}
        />
      </main>
    </>
  );
}
