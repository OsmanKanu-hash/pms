// Mortality records from the server, newest date first.
import { useQuery } from "@tanstack/react-query";
import { api } from "../../api/client.js";
import { queryKeys } from "../../api/queryKeys.js";
import { useResourceMutations } from "../../hooks/useResourceMutations.js";

export function useMortality() {
  return useQuery({ queryKey: queryKeys.mortality, queryFn: () => api.get("/mortality") });
}

export function useMortalityMutations() {
  return useResourceMutations("/mortality");
}
