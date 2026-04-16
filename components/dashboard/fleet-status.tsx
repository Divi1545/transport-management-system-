import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDateTime } from "@/lib/format";

export type FleetRow = {
  id: string;
  plateNumber: string;
  driverName: string | null;
  lastFuel: { level: number; at: Date; engineOn: boolean } | null;
  baseline: boolean;
  alertsWeek: number;
};

export function FleetStatusTable({ rows }: { rows: FleetRow[] }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Plate</TableHead>
          <TableHead>Driver</TableHead>
          <TableHead>Last fuel</TableHead>
          <TableHead>Last engine</TableHead>
          <TableHead>Baseline</TableHead>
          <TableHead className="text-right">Alerts (7d)</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.length === 0 && (
          <TableRow>
            <TableCell colSpan={6} className="text-center text-[#888888]">
              No vehicles configured.
            </TableCell>
          </TableRow>
        )}
        {rows.map((r) => (
          <TableRow key={r.id}>
            <TableCell className="font-semibold">{r.plateNumber}</TableCell>
            <TableCell>{r.driverName ?? "—"}</TableCell>
            <TableCell>
              {r.lastFuel ? (
                <span>
                  <span className="text-[#F5F5F5]">{r.lastFuel.level.toFixed(1)}L</span>
                  <span className="block text-[11px] text-[#666666]">
                    {formatDateTime(new Date(r.lastFuel.at))}
                  </span>
                </span>
              ) : (
                <span className="text-[#888888]">No data</span>
              )}
            </TableCell>
            <TableCell>
              {r.lastFuel ? (
                <Badge variant={r.lastFuel.engineOn ? "success" : "default"}>
                  {r.lastFuel.engineOn ? "ON" : "OFF"}
                </Badge>
              ) : (
                "—"
              )}
            </TableCell>
            <TableCell>
              {r.baseline ? (
                <Badge variant="success">Yes</Badge>
              ) : (
                <Badge variant="default">No</Badge>
              )}
            </TableCell>
            <TableCell className="text-right">{r.alertsWeek}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
