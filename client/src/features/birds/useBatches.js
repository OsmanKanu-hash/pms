// Bird batches from the server. Each batch arrives with its calculated fields:
// deaths, alive (birds still living), ageWeeks and ageDays.
import { useQuery } from "@tanstack/react-query";
import { api } from "../../api/client.js";
import { queryKeys } from "../../api/queryKeys.js";
import { useResourceMutations } from "../../hooks/useResourceMutations.js";

export function useBatches() {
  return useQuery({ queryKey: queryKeys.batches, queryFn: () => api.get("/batches") });
}

export function useBatchMutations() {
  return useResourceMutations("/batches");
}

// Farm-wide totals: { registered, deaths, available, layersPresent, byType }.
// Calculated by the server; readable by every role.
export function useFarmSummary() {
  return useQuery({ queryKey: queryKeys.summary, queryFn: () => api.get("/summary") });
}
