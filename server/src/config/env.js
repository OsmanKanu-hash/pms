// Reads configuration from environment variables (loaded from server/.env by
// the npm scripts). Everything else imports from here, never from process.env.
const nodeEnv = process.env.NODE_ENV ?? "development";

export const env = {
  nodeEnv,
  isProduction: nodeEnv === "production",
  port: Number(process.env.PORT) || 4000,
  databaseUrl: process.env.DATABASE_URL ?? "",
  sessionDays: Number(process.env.SESSION_DAYS) || 7,
};
