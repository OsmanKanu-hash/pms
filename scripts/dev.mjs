// Starts the client (Vite) and the server (Node API) together for development.
// Run with "npm run dev". Press Ctrl+C to stop both.
import { spawn } from "node:child_process";

const targets = [
  { name: "client", color: "\x1b[32m" },
  { name: "server", color: "\x1b[34m" },
];
const reset = "\x1b[0m";
const children = [];
let stopping = false;

function stopAll(exitCode = 0) {
  if (stopping) return;
  stopping = true;
  for (const child of children) child.kill();
  process.exitCode = exitCode;
}

for (const { name, color } of targets) {
  // shell: true lets Windows find npm.cmd.
  const child = spawn(`npm run dev -w ${name}`, { shell: true, stdio: ["inherit", "pipe", "pipe"] });
  children.push(child);

  const print = (chunk) => {
    for (const line of chunk.toString().split(/\r?\n/)) {
      if (line.trim()) console.log(`${color}[${name}]${reset} ${line}`);
    }
  };
  child.stdout.on("data", print);
  child.stderr.on("data", print);
  child.on("exit", (code) => {
    if (!stopping) {
      console.log(`${color}[${name}]${reset} stopped (exit code ${code}). Stopping the other process too.`);
      stopAll(code ?? 1);
    }
  });
}

process.on("SIGINT", () => stopAll(0));
process.on("SIGTERM", () => stopAll(0));
