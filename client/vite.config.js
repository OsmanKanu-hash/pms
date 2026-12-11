import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@shared": fileURLToPath(new URL("../shared", import.meta.url)),
    },
  },
  server: {
    host: "0.0.0.0",
    port: 5173,
    // The browser only ever talks to Vite; /api calls are forwarded to the Node server.
    proxy: {
      // Set API_URL to point the client at a server on another port or machine.
      "/api": process.env.API_URL ?? "http://localhost:4000",
    },
  },
});
