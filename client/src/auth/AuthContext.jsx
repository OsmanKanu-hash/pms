// Holds the signed-in user and answers "can this person see / change this area?".
// These checks only decide what to show; the server enforces the same rules.
import { createContext, useContext, useEffect, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { canRead as roleCanRead, canWrite as roleCanWrite, getRole } from "@shared/permissions.js";
import { api, setUnauthorizedHandler } from "../api/client.js";
import { queryKeys } from "../api/queryKeys.js";

const AuthContext = createContext(null);

async function fetchCurrentUser() {
  try {
    return (await api.get("/auth/me")).user;
  } catch (error) {
    if (error.status === 401) return null; // not signed in
    throw error;
  }
}

export function AuthProvider({ children }) {
  const queryClient = useQueryClient();
  const { data: user = null, isLoading, error } = useQuery({
    queryKey: queryKeys.me,
    queryFn: fetchCurrentUser,
    staleTime: Infinity,
  });

  useEffect(() => {
    setUnauthorizedHandler(() => queryClient.setQueryData(queryKeys.me, null));
    return () => setUnauthorizedHandler(null);
  }, [queryClient]);

  const value = useMemo(() => {
    const role = user ? getRole(user.role) : null;
    // Drops every cached list so one user never sees another user's data.
    const clearFarmData = () => queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== queryKeys.me[0] });
    return {
      user,
      role,
      isLoading,
      loadError: error,
      canRead: (area) => Boolean(user) && roleCanRead(user.role, area),
      canWrite: (area) => Boolean(user) && roleCanWrite(user.role, area),
      async login(email, password) {
        const result = await api.post("/auth/login", { email, password });
        clearFarmData();
        queryClient.setQueryData(queryKeys.me, result.user);
      },
      async logout() {
        try {
          await api.post("/auth/logout");
        } finally {
          queryClient.setQueryData(queryKeys.me, null);
          clearFarmData();
        }
      },
    };
  }, [user, isLoading, error, queryClient]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside <AuthProvider>.");
  return value;
}
