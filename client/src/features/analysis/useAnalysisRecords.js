// The records behind the Analysis page for one date range, from the server
// (GET /api/analysis/records): { from, to, today, batches, eggs, deaths,
// money, feed, vaccines }. Cached per range; the key starts with
// queryKeys.analysis, so saving any record refreshes it.
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { api } from "../../api/client.js";
import { queryKeys } from "../../api/queryKeys.js";

export function useAnalysisRecords(from, to) {
  return useQuery({
    queryKey: [...queryKeys.analysis, "records", from, to],
    queryFn: () => api.get(`/analysis/records?from=${from}&to=${to}`),
    // While a new period loads, keep showing the last one instead of blanks.
    placeholderData: keepPreviousData,
  });
}
