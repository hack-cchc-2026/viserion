import "server-only";
import { crearModelo, procesarAnalisisPreventivoDiario } from "@reagenda/agent";
import { prisma } from "@reagenda/db";

export const runDailyAnalysisBatch = async () => {
  const modelo = crearModelo();
  if (!modelo) return null;
  return procesarAnalisisPreventivoDiario({ db: prisma, modelo });
};
