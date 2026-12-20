import { crearModelo, procesarAnalisisPreventivoDiario } from "@reagenda/agent";
import { prisma } from "@reagenda/db";
import { connection, type NextRequest } from "next/server";
import { handleDailyAnalysisRequest } from "@/lib/auth/daily-analysis-handler";

export const maxDuration = 300;

export async function POST(request: NextRequest) {
  await connection();
  return handleDailyAnalysisRequest(request, {
    runBatch: async () => {
      const modelo = crearModelo();
      if (!modelo) return null;
      return procesarAnalisisPreventivoDiario({ db: prisma, modelo });
    },
  });
}
