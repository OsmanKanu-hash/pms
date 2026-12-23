// Save and delete for one API resource, with the error message kept in state
// so the page can show it. errorDetails says which fields the server refused,
// as [{ field, message }]; it is empty when the problem is not about one field.
//
//   const { save, remove, error, clearError, isSaving } = useResourceMutations("/eggs");
//   if (await save(form.editingId, payload)) form.reset();   // id null = create
import { useCallback, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { api } from "../api/client.js";
import { queryKeys } from "../api/queryKeys.js";

export function useResourceMutations(path) {
  const queryClient = useQueryClient();
  const [error, setError] = useState("");
  const [errorDetails, setErrorDetails] = useState([]);
  const [isSaving, setIsSaving] = useState(false);

  const clearError = useCallback(() => {
    setError("");
    setErrorDetails([]);
  }, []);

  // Runs one request, refreshes every list, and reports success as true/false.
  const run = useCallback(
    async (action) => {
      clearError();
      setIsSaving(true);
      try {
        const result = await action();
        // Lists on screen are refetched now. Lists cached for other pages are
        // thrown away, so those pages load fresh figures instead of briefly
        // showing numbers from before this change.
        // A list still loading from before the change is cancelled first, so its
        // out-of-date answer is not mistaken for the refreshed one.
        // The refresh is not awaited: the form is free again as soon as the save
        // succeeds, and the lists update when their data arrives.
        const isFarmData = (query) => query.queryKey[0] !== queryKeys.me[0];
        queryClient.removeQueries({ predicate: isFarmData, type: "inactive" });
        await queryClient.cancelQueries({ predicate: isFarmData });
        void queryClient.invalidateQueries({ predicate: isFarmData });
        return result ?? true;
      } catch (requestError) {
        setError(requestError.message);
        setErrorDetails(requestError.details ?? []);
        return false;
      } finally {
        setIsSaving(false);
      }
    },
    [queryClient, clearError],
  );

  const save = useCallback(
    (id, body) => run(() => (id ? api.put(`${path}/${id}`, body) : api.post(path, body))),
    [path, run],
  );
  const remove = useCallback((id) => run(() => api.delete(`${path}/${id}`)), [path, run]);

  return { save, remove, run, error, errorDetails, clearError, isSaving };
}
