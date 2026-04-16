import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { Topbar } from "@/components/layout/topbar";
import { SettingsForm } from "./settings-form";

export default async function SettingsPage() {
  const session = await getServerSession(authOptions);
  const settings = await prisma.appSettings.findUnique({ where: { id: "default" } });
  const vehicles = await prisma.vehicle.findMany({ orderBy: { plateNumber: "asc" } });

  return (
    <>
      <Topbar title="Admin settings" />
      <main className="flex-1 space-y-8 p-6">
        <p className="text-sm text-[#888888]">
          Signed in as <span className="font-mono text-[#F5F5F5]">{session?.user?.email}</span>.
          Integration secrets below override process env when set (stored in Supabase).
        </p>
        <SettingsForm
          initial={{
            wialonToken: settings?.wialonToken ?? "",
            telegramBotToken: settings?.telegramBotToken ?? "",
            telegramChatId: settings?.telegramChatId ?? "",
          }}
          vehicles={vehicles.map((v) => ({
            id: v.id,
            plateNumber: v.plateNumber,
            sigmaHighOverride: v.sigmaHighOverride,
            sigmaMediumOverride: v.sigmaMediumOverride,
            sigmaLowOverride: v.sigmaLowOverride,
          }))}
        />
      </main>
    </>
  );
}
