// The dashboard's figures, calculated by the server (GET /api/dashboard):
//   { latestEggDay: { date, eggs, layers, percent } | null,
//     eggsThisMonth: { from, to, eggs, days } | null   (the 1st of this month to today),
//     feedThisMonth: { from, to, total, days } | null  (feed needed over the same days, kg),
//     feed: { total, birds }, vaccinations: { completed, total },
//     finance: { totalIncome, totalExpenditure, netProfit } | null }
// finance is null for roles that may not see money.
import { useQuery } from "@tanstack/react-query";
import { api } from "../../api/client.js";
import { queryKeys } from "../../api/queryKeys.js";

export function useDashboard() {
  return useQuery({ queryKey: queryKeys.dashboard, queryFn: () => api.get("/dashboard") });
}
