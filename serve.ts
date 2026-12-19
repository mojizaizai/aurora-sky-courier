// Tiny static server for play-testing: `node serve.ts`, then open
// http://localhost:8080 — serves game/ only, no network beyond localhost.
import { createServer } from "node:http";
import { existsSync, readFileSync } from "node:fs";
import { join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(fileURLToPath(new URL(".", import.meta.url)), "game");
const types: Record<string, string> = {
  ".html": "text/html", ".js": "text/javascript", ".css": "text/css",
  ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg",
};

createServer((req, res) => {
  const clean = decodeURIComponent((req.url ?? "/").split("?")[0]);
  const rel = normalize(clean === "/" ? "index.html" : clean.replace(/^\//, ""));
  const path = join(root, rel);
  if (!path.startsWith(root) || !existsSync(path)) {
    res.writeHead(404); res.end("not found"); return;
  }
  const ext = rel.slice(rel.lastIndexOf("."));
  res.writeHead(200, { "content-type": types[ext] ?? "application/octet-stream" });
  res.end(readFileSync(path));
}).listen(8080, () => console.log("Aurora Sky Courier at http://localhost:8080"));
