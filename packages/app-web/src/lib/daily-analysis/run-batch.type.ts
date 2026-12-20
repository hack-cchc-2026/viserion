import type { DailyPreventiveAnalysisResponse } from "@reagenda/db/contracts";

export type RunBatch = () => Promise<DailyPreventiveAnalysisResponse | null>;
