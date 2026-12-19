import { MessageSquare } from "lucide-react";
import { BlockStatusBadge, type BlockStatus } from "@/components/status/BlockStatusBadge";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export type ShortageRow = {
  id: string;
  label: string;
  front: string;
  day: string;
  required: number;
  covered: number;
  shortage: number;
  status: BlockStatus;
};

type ShortageCardProps = {
  title: string;
  rows: ShortageRow[];
  totalLabel: string;
  totalValue: string;
  source: { author: string; text: string };
};

export function ShortageCard({ title, rows, totalLabel, totalValue, source }: ShortageCardProps) {
  return (
    <section className="rounded-xl border border-border bg-background px-3 py-3">
      <h3 className="px-1 text-xs font-bold tracking-wide text-muted-foreground uppercase">{title}</h3>
      <Table className="mt-2 text-xs">
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="h-8 px-1 text-muted-foreground">Bloque</TableHead>
            <TableHead className="h-8 px-1 text-right text-muted-foreground">
              <abbr title="Requerido" className="no-underline">Req.</abbr>
            </TableHead>
            <TableHead className="h-8 px-1 text-right text-muted-foreground">
              <abbr title="Cubierto" className="no-underline">Cub.</abbr>
            </TableHead>
            <TableHead className="h-8 px-1 text-muted-foreground">Estado</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.id} className="hover:bg-transparent">
              <TableCell className="px-1 py-2">
                <span className="font-semibold">{row.label}</span> · {row.front}
                <span className="block text-muted-foreground">{row.day}</span>
              </TableCell>
              <TableCell className="lw-tabular px-1 py-2 text-right">{row.required}</TableCell>
              <TableCell className="lw-tabular px-1 py-2 text-right">{row.covered}</TableCell>
              <TableCell className="px-1 py-2">
                <BlockStatusBadge
                  status={row.status}
                  label={row.status === "short" ? `Faltan ${row.shortage}` : undefined}
                />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
        <TableFooter className="bg-transparent">
          <TableRow className="hover:bg-transparent">
            <TableCell colSpan={3} className="px-1 py-2 font-semibold">
              {totalLabel}
            </TableCell>
            <TableCell className="lw-tabular px-1 py-2 font-semibold">{totalValue}</TableCell>
          </TableRow>
        </TableFooter>
      </Table>
      <p className="mt-2 flex items-start gap-2 px-1 text-xs text-muted-foreground">
        <MessageSquare aria-hidden className="mt-px size-3.5 shrink-0" />
        <span>
          Mensaje original de {source.author}: &quot;{source.text}&quot;
        </span>
      </p>
    </section>
  );
}
