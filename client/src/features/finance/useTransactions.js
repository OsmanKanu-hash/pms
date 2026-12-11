// Income and expenditure from the server. kind is "income" or "expenditure".
import { useQuery } from "@tanstack/react-query";
import { api } from "../../api/client.js";
import { queryKeys } from "../../api/queryKeys.js";
import { useResourceMutations } from "../../hooks/useResourceMutations.js";

export function useTransactions(kind) {
  return useQuery({ queryKey: queryKeys.transactions(kind), queryFn: () => api.get(`/transactions?kind=${kind}`) });
}

export function useTransactionMutations() {
  return useResourceMutations("/transactions");
}
