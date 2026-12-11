// Egg records from the server, newest date first. Each one carries
// layersAliveOnDate and productionPercent as they were on its own date.
import { useQuery } from "@tanstack/react-query";
import { api } from "../../api/client.js";
import { queryKeys } from "../../api/queryKeys.js";
import { useResourceMutations } from "../../hooks/useResourceMutations.js";

export function useEggRecords() {
  return useQuery({ queryKey: queryKeys.eggs, queryFn: () => api.get("/eggs") });
}

export function useEggMutations() {
  return useResourceMutations("/eggs");
}
