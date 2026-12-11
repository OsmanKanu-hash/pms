// Entry point: starts the HTTP server and shuts it down cleanly.
import { createServer } from "node:http";
import { createApp } from "./app.js";
import { closePool, isDatabaseConfigured } from "./config/db.js";
import { env } from "./config/env.js";

const server = createServer(createApp());

server.listen(env.port, () => {
  console.log(`PMS API listening on http://localhost:${env.port} (${env.nodeEnv})`);
  if (!isDatabaseConfigured()) {
    console.warn("DATABASE_URL is not set. Copy server/.env.example to server/.env to connect to Supabase.");
  }
});

server.on("error", (error) => {
  if (error.code === "EADDRINUSE") {
    console.error(`Port ${env.port} is already in use. Another copy of the server is probably running; stop it or set PORT in server/.env.`);
  } else {
    console.error("Server error:", error.message);
  }
  process.exit(1);
});

function shutdown() {
  server.close(async () => {
    await closePool();
    process.exit(0);
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
