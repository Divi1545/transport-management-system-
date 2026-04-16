import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash("admin123", 10);

  await prisma.user.upsert({
    where: { email: "admin@wedage.lk" },
    create: {
      email: "admin@wedage.lk",
      passwordHash,
      name: "Fleet Admin",
      mustChangePassword: true,
    },
    update: {
      passwordHash,
      mustChangePassword: true,
    },
  });

  await prisma.appSettings.upsert({
    where: { id: "default" },
    create: { id: "default" },
    update: {},
  });

  const vehicles = [
    {
      wialonUnitId: "100001",
      plateNumber: "WP-CAB-001",
      model: "Fuso Fighter",
      driverName: "K. Perera",
    },
    {
      wialonUnitId: "100002",
      plateNumber: "WP-CAB-014",
      model: "Isuzu Giga",
      driverName: "S. Fernando",
    },
    {
      wialonUnitId: "100003",
      plateNumber: "CAB-7788",
      model: "Hino 500",
      driverName: "R. Silva",
    },
  ];

  for (const v of vehicles) {
    await prisma.vehicle.upsert({
      where: { wialonUnitId: v.wialonUnitId },
      create: { ...v, isActive: true },
      update: {
        plateNumber: v.plateNumber,
        model: v.model,
        driverName: v.driverName,
        isActive: true,
      },
    });
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
