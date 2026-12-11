// Team members from the server: { id, name, email, role, isActive }.
import { useQuery } from "@tanstack/react-query";
import { api } from "../../api/client.js";
import { queryKeys } from "../../api/queryKeys.js";
import { useResourceMutations } from "../../hooks/useResourceMutations.js";

export function useUsers() {
  return useQuery({ queryKey: queryKeys.users, queryFn: () => api.get("/users") });
}

export function useUserMutations() {
  return useResourceMutations("/users");
}
