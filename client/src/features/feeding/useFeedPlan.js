// Daily feed requirement, calculated by the server for each batch from its own
// bird type and current age, then added together.
//   { rows: [{ batch, gramsPerBird, total, morning, afternoon, evening }],
//     birds, total, morning, afternoon, evening }   (kilograms)
import { useQuery } from "@tanstack/react-query";
import { api } from "../../api/client.js";
import { queryKeys } from "../../api/queryKeys.js";

export function useFeedPlan() {
  return useQuery({ queryKey: queryKeys.feedPlan, queryFn: () => api.get("/feed-plan") });
}
