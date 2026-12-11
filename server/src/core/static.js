// Serves the built React app (client/dist) in production, so one Node process
// hosts both the API and the website. Unknown paths fall back to index.html so
// React Router URLs work on refresh. In development Vite serves the client.
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DIST_DIR = fileURLToPath(new URL("../../../client/dist", import.meta.url));

const CONTENT_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
};

async function isFile(filePath) {
  try {
    return (await stat(filePath)).isFile();
  } catch {
    return false;
  }
}

// Returns true if a file was sent.
export async function serveStatic(req, res, pathname) {
  if (req.method !== "GET" && req.method !== "HEAD") return false;

  let relativePath;
  try {
    relativePath = decodeURIComponent(pathname);
  } catch {
    return false;
  }

  let filePath = path.join(DIST_DIR, relativePath);
  // Refuse anything that resolves outside client/dist.
  if (filePath !== DIST_DIR && !filePath.startsWith(DIST_DIR + path.sep)) return false;

  if (!(await isFile(filePath))) {
    filePath = path.join(DIST_DIR, "index.html");
    if (!(await isFile(filePath))) return false;
  }

  const extension = path.extname(filePath).toLowerCase();
  const isAsset = filePath.includes(`${path.sep}assets${path.sep}`);
  res.writeHead(200, {
    "Content-Type": CONTENT_TYPES[extension] ?? "application/octet-stream",
    // Vite puts a content hash in asset file names, so they can be cached forever.
    "Cache-Control": isAsset ? "public, max-age=31536000, immutable" : "no-cache",
  });
  if (req.method === "HEAD") {
    res.end();
  } else {
    createReadStream(filePath).pipe(res);
  }
  return true;
}
