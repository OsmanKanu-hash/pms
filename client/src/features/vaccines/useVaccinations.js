// A batch's vaccine checklist. Each item has a status: done, overdue, due or upcoming.
import { useQuery } from "@tanstack/react-query";
import { api } from "../../api/client.js";
import { queryKeys } from "../../api/queryKeys.js";
import { useResourceMutations } from "../../hooks/useResourceMutations.js";

export function useVaccinations(batchId) {
  return useQuery({
    queryKey: queryKeys.vaccinations(batchId),
    queryFn: () => api.get(`/batches/${batchId}/vaccinations`),
    enabled: Boolean(batchId),
  });
}

export function useVaccinationToggle(batchId) {
  const { run, error, isSaving } = useResourceMutations(`/batches/${batchId}/vaccinations`);
  const setCompleted = (vaccineId, completed) =>
    run(() => api.put(`/batches/${batchId}/vaccinations/${vaccineId}`, { completed }));
  return { setCompleted, error, isSaving };
}
