"use client";

import { useTransition } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { saveAppSettings, updateVehicleThresholds } from "@/app/actions/settings";

type Props = {
  initial: { wialonToken: string; telegramBotToken: string; telegramChatId: string };
  vehicles: {
    id: string;
    plateNumber: string;
    sigmaHighOverride: number | null;
    sigmaMediumOverride: number | null;
    sigmaLowOverride: number | null;
  }[];
};

export function SettingsForm({ initial, vehicles }: Props) {
  const [pending, start] = useTransition();

  return (
    <div className="space-y-8">
      <Card>
        <CardHeader>
          <CardTitle>Integrations</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            className="grid gap-4 md:grid-cols-2"
            action={(fd) =>
              start(async () => {
                await saveAppSettings({
                  wialonToken: fd.get("wialonToken")?.toString(),
                  telegramBotToken: fd.get("telegramBotToken")?.toString(),
                  telegramChatId: fd.get("telegramChatId")?.toString(),
                });
              })
            }
          >
            <div className="grid gap-2 md:col-span-2">
              <Label htmlFor="wialonToken">Wialon token override</Label>
              <Input
                id="wialonToken"
                name="wialonToken"
                defaultValue={initial.wialonToken}
                placeholder="Leave blank to use WIALON_TOKEN from env"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="telegramBotToken">Telegram bot token override</Label>
              <Input
                id="telegramBotToken"
                name="telegramBotToken"
                defaultValue={initial.telegramBotToken}
                placeholder="TELEGRAM_BOT_TOKEN"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="telegramChatId">Telegram chat ID override</Label>
              <Input
                id="telegramChatId"
                name="telegramChatId"
                defaultValue={initial.telegramChatId}
                placeholder="TELEGRAM_CHAT_ID"
              />
            </div>
            <div className="md:col-span-2">
              <Button type="submit" disabled={pending}>
                Save integration overrides
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Per-vehicle σ thresholds</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <p className="text-sm text-[#888888]">
            Defaults: HIGH ≥ 4σ, MEDIUM ≥ 2.5σ, LOW ≥ 2σ. Leave blank to use defaults.
          </p>
          {vehicles.map((v) => (
            <form
              key={v.id}
              className="grid gap-3 rounded-md border border-[#2A2A2A] bg-[#111111] p-4 md:grid-cols-4"
              action={(fd) =>
                start(async () => {
                  await updateVehicleThresholds(v.id, {
                    sigmaHighOverride: parseNullable(fd.get("high")),
                    sigmaMediumOverride: parseNullable(fd.get("medium")),
                    sigmaLowOverride: parseNullable(fd.get("low")),
                  });
                })
              }
            >
              <div className="font-mono text-sm text-[#F5F5F5]">{v.plateNumber}</div>
              <div className="grid gap-1">
                <Label className="text-xs">HIGH σ</Label>
                <Input name="high" defaultValue={v.sigmaHighOverride ?? ""} placeholder="4" />
              </div>
              <div className="grid gap-1">
                <Label className="text-xs">MEDIUM σ</Label>
                <Input name="medium" defaultValue={v.sigmaMediumOverride ?? ""} placeholder="2.5" />
              </div>
              <div className="flex items-end gap-2">
                <div className="grid flex-1 gap-1">
                  <Label className="text-xs">LOW σ</Label>
                  <Input name="low" defaultValue={v.sigmaLowOverride ?? ""} placeholder="2" />
                </div>
                <Button type="submit" size="sm" variant="secondary" disabled={pending}>
                  Save
                </Button>
              </div>
            </form>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

function parseNullable(v: FormDataEntryValue | null) {
  if (v === null || v === undefined) return null;
  const s = v.toString().trim();
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}
