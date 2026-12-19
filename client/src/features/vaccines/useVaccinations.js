// A batch's vaccine checklist. Each item has a status: done, overdue, due or upcoming.
import { useQueries, useQuery } from "@tanstack/react-query";
import { api } from "../../api/client.js";
import { queryKeys } from "../../api/queryKeys.js";
import { useResourceMutations } from "../../hooks/useResourceMutations.js";

const scheduleQuery = (batchId) => ({
  queryKey: queryKeys.vaccinations(batchId),
  queryFn: () => api.get(`/batches/${batchId}/vaccinations`),
  enabled: Boolean(batchId),
});

export function useVaccinations(batchId) {
  return useQuery(scheduleQuery(batchId));
}

// Every batch's checklist, for the farm-wide totals. Shares its cache with
// useVaccinations, so the chosen batch is not fetched twice.
//   returns { schedules: { [batchId]: items }, isLoading, error }
export function useAllVaccinations(batches) {
  return useQueries({
    queries: batches.map((batch) => scheduleQuery(batch.id)),
    combine: (results) => ({
      schedules: Object.fromEntries(batches.map((batch, index) => [batch.id, results[index]?.data])),
      isLoading: results.some((result) => result.isLoading),
      error: results.find((result) => result.error)?.error ?? null,
    }),
  });
}

export function useVaccinationToggle(batchId) {
  const { run, error, isSaving } = useResourceMutations(`/batches/${batchId}/vaccinations`);
  const setCompleted = (vaccineId, completed) =>
    run(() => api.put(`/batches/${batchId}/vaccinations/${vaccineId}`, { completed }));
  return { setCompleted, error, isSaving };
}
