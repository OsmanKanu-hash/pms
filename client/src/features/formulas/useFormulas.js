// Feed formulas from the server: { id, stage, ageRange, ingredients: [{ name, percent }] }.
import { useQuery } from "@tanstack/react-query";
import { api } from "../../api/client.js";
import { queryKeys } from "../../api/queryKeys.js";
import { useResourceMutations } from "../../hooks/useResourceMutations.js";

export function useFormulas() {
  return useQuery({ queryKey: queryKeys.formulas, queryFn: () => api.get("/formulas") });
}

export function useFormulaMutations() {
  return useResourceMutations("/formulas");
}
