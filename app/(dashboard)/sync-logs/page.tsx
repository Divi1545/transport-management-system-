import { prisma } from "@/lib/prisma";
import { Topbar } from "@/components/layout/topbar";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/format";

export default async function SyncLogsPage() {
  const logs = await prisma.syncLog.findMany({ orderBy: { syncedAt: "desc" }, take: 100 });

  return (
    <>
      <Topbar title="Sync history" />
      <main className="flex-1 space-y-4 p-6">
        <p className="text-sm text-[#888888]">
          Vercel cron hits `/api/cron/sync` every 15 minutes. Status reflects Wialon ingestion and
          fraud evaluation.
        </p>
        <div className="overflow-x-auto rounded-lg border border-[#2A2A2A]">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Time</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Vehicles</TableHead>
                <TableHead>Readings</TableHead>
                <TableHead>Alerts</TableHead>
                <TableHead>Error</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {logs.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-[#888888]">
                    No sync runs yet.
                  </TableCell>
                </TableRow>
              )}
              {logs.map((l) => (
                <TableRow key={l.id}>
                  <TableCell className="font-mono text-xs">
                    {formatDateTime(new Date(l.syncedAt))}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        l.status === "SUCCESS"
                          ? "success"
                          : l.status === "PARTIAL"
                            ? "medium"
                            : "high"
                      }
                    >
                      {l.status}
                    </Badge>
                  </TableCell>
                  <TableCell>{l.vehicleCount}</TableCell>
                  <TableCell>{l.readingCount}</TableCell>
                  <TableCell>{l.alertCount}</TableCell>
                  <TableCell className="max-w-md truncate text-xs text-[#888888]">
                    {l.errorMessage ?? "—"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </main>
    </>
  );
}
