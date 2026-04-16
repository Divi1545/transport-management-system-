import { prisma } from "./prisma";

export async function updateBaseline(vehicleId: string, fuelDrop: number) {
  const existing = await prisma.vehicleBaseline.findUnique({
    where: { vehicleId },
  });
  if (!existing) {
    await prisma.vehicleBaseline.create({
      data: { vehicleId, meanDrop: fuelDrop, stdDev: 0, sampleCount: 1 },
    });
    return;
  }
  const n = existing.sampleCount + 1;
  const delta = fuelDrop - existing.meanDrop;
  const newMean = existing.meanDrop + delta / n;
  const delta2 = fuelDrop - newMean;
  const newVariance =
    (existing.sampleCount * existing.stdDev ** 2 + delta * delta2) / n;
  const newStdDev = Math.sqrt(Math.max(newVariance, 0));
  await prisma.vehicleBaseline.update({
    where: { vehicleId },
    data: { meanDrop: newMean, stdDev: newStdDev, sampleCount: n },
  });
}
