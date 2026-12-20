import type { PrismaClient } from "@reagenda/db";
import { sumarMinutos } from "./reloj.ts";

export type ClockSource = Pick<PrismaClient, "work" | "auditEventRecord" | "deliveryCommitmentRecord">;

const latest = (instants: string[]): string =>
  instants.reduce((current, candidate) => (Date.parse(candidate) > Date.parse(current) ? candidate : current));

export const nextSimulatedInstant = async (db: ClockSource, workId: string): Promise<string | null> => {
  const work = await db.work.findUnique({ where: { workId }, select: { simulatedNow: true } });
  if (!work) return null;
  const events = await db.auditEventRecord.findMany({ where: { workId }, select: { occurredAt: true } });
  const commitments = await db.deliveryCommitmentRecord.findMany({ where: { workId }, select: { evidenceJson: true } });
  const answered = commitments.map((row) => sumarMinutos((JSON.parse(row.evidenceJson) as { receivedAt: string }).receivedAt, 1));
  return sumarMinutos(latest([work.simulatedNow, ...events.map((event) => event.occurredAt), ...answered]), 1);
};
