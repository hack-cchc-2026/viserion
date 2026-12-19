import { BLOCK_STATUS_ORDER, BlockStatusBadge, type BlockStatus } from "@/components/status/BlockStatusBadge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export type WorkItemRow = {
  code: string;
  name: string;
  status: BlockStatus;
  reason: string;
  owner: string;
  firstGap?: string;
  startDate: string;
};

type WorkItemTableProps = {
  rows: WorkItemRow[];
  onOpen?: (code: string) => void;
};

function bySeverityThenStart(a: WorkItemRow, b: WorkItemRow) {
  const severity = BLOCK_STATUS_ORDER.indexOf(a.status) - BLOCK_STATUS_ORDER.indexOf(b.status);
  return severity || a.startDate.localeCompare(b.startDate);
}

export function WorkItemTable({ rows, onOpen }: WorkItemTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead>Partida</TableHead>
          <TableHead>Estado</TableHead>
          <TableHead>Motivo</TableHead>
          <TableHead>Responsable</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {[...rows].sort(bySeverityThenStart).map((row) => (
          <TableRow
            key={row.code}
            className={onOpen ? "cursor-pointer" : undefined}
            onClick={onOpen ? () => onOpen(row.code) : undefined}
          >
            <TableCell>
              <span className="lw-tabular font-semibold">{row.code}</span>
              <span className="block text-muted-foreground">{row.name}</span>
            </TableCell>
            <TableCell>
              <BlockStatusBadge status={row.status} />
              {row.firstGap && <span className="lw-tabular mt-1 block text-xs text-muted-foreground">{row.firstGap}</span>}
            </TableCell>
            <TableCell className="whitespace-normal">{row.reason}</TableCell>
            <TableCell>{row.owner}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
