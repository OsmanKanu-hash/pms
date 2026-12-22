// Names for each cached list. After any save or delete, every list except the
// signed-in user is refreshed (see hooks/useResourceMutations.js), because the
// records depend on each other: a death changes batches, eggs and analysis.
export const queryKeys = {
  me: ["auth", "me"],
  users: ["users"],
  batches: ["batches"],
  eggs: ["eggs"],
  mortality: ["mortality"],
  transactions: (kind) => ["transactions", kind],
  vaccinations: (batchId) => ["vaccinations", batchId],
  formulas: ["formulas"],
  // The audit log is read-only; it refreshes with everything else after a save.
  auditLog: (params) => ["audit-log", params],
  auditOverview: ["audit-log", "overview"],
  // Figures calculated by the server.
  summary: ["summary"],
  feedPlan: ["feed-plan"],
  dashboard: ["dashboard"],
  analysis: ["analysis"],
};
