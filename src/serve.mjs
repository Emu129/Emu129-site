// Petit serveur de développement pour dist/ : node src/serve.mjs, puis http://localhost:4000
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "dist");
const port = Number(process.env.PORT ?? 4000);
const TYPES = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml", ".xml": "application/xml; charset=utf-8", ".png": "image/png", ".ico": "image/x-icon",
};

async function resolve(urlPath) {
  const file = path.join(root, path.normalize(decodeURIComponent(urlPath)).replace(/^([/\\])+/, ""));
  if (!file.startsWith(root)) return null;
  try {
    const info = await stat(file);
    return info.isDirectory() ? resolve(path.join(urlPath, "index.html")) : file;
  } catch {
    return null;
  }
}

createServer(async (request, response) => {
  const urlPath = new URL(request.url, "http://localhost").pathname;
  const file = await resolve(urlPath);
  if (!file) {
    response.writeHead(404, { "content-type": TYPES[".html"] });
    response.end(await readFile(path.join(root, "404.html")));
    return;
  }
  response.writeHead(200, { "content-type": TYPES[path.extname(file)] ?? "application/octet-stream" });
  response.end(await readFile(file));
}).listen(port, () => console.log(`http://localhost:${port}`));
