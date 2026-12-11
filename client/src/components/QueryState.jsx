// Shows "Loading…" or the error for one or more queries; renders nothing once
// they have all loaded.  <QueryState queries={[batchesQuery, eggsQuery]} />
import Notice from "./Notice.jsx";

export default function QueryState({ queries }) {
  const failed = queries.find((query) => query.error);
  if (failed) return <Notice tone="error">{failed.error.message}</Notice>;
  if (queries.some((query) => query.isLoading)) return <p className="loading-text">Loading…</p>;
  return null;
}
