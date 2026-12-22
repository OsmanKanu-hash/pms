// The audit log from the server. It is read-only: there are no mutations.
//   useAuditLog(filters)  one page: { entries, total, page, pageSize }
//   useAuditOverview()    figures for the top of the page and the side cards
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { api } from "../../api/client.js";
import { queryKeys } from "../../api/queryKeys.js";

export function useAuditLog(filters) {
  // Empty filters are left out of the address.
  const params = Object.fromEntries(Object.entries(filters).filter(([, value]) => value !== undefined && value !== ""));
  return useQuery({
    queryKey: queryKeys.auditLog(params),
    queryFn: () => api.get(`/audit-log?${new URLSearchParams(params)}`),
    // Keep the current page on screen while the next one loads.
    placeholderData: keepPreviousData,
  });
}

export function useAuditOverview() {
  // Days are counted in this browser's time zone.
  const tzOffset = new Date().getTimezoneOffset();
  return useQuery({
    queryKey: queryKeys.auditOverview,
    queryFn: () => api.get(`/audit-log/overview?tzOffset=${tzOffset}`),
  });
}
