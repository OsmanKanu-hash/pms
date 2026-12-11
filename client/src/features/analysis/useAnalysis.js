// The Analysis page's figures, calculated by the server (GET /api/analysis):
//   cards: [{ key, label, value, unit, status, note }]
//   eggDays, birdsByType, deathsByCause, incomeByCategory, expenditureByCategory
import { useQuery } from "@tanstack/react-query";
import { api } from "../../api/client.js";
import { queryKeys } from "../../api/queryKeys.js";

export function useAnalysis() {
  return useQuery({ queryKey: queryKeys.analysis, queryFn: () => api.get("/analysis") });
}
