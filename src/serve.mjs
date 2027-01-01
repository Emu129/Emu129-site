// Petit serveur de développement pour dist/ : node src/serve.mjs, puis http://localhost:4000
// API_URL (par exemple http://127.0.0.1:8080, un serveur Emu129 lancé en local) : /api/ y est relayé, comme le fait
// nginx dans l'image Docker. Sans lui, /api/ répond 502 et les pages qui s'en servent le disent.
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "dist");
const port = Number(process.env.PORT ?? 4000);
const apiUrl = process.env.API_URL ?? "";
// Dessins du jeu faits par tools/ExportImages.java d'Emu129-client-ruffle ; sans eux, le site montre son icône neutre.
const imagesRoot = process.env.IMAGES_DIR ? path.resolve(process.env.IMAGES_DIR) : null;
const TYPES = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml", ".xml": "application/xml; charset=utf-8", ".png": "image/png", ".ico": "image/x-icon", ".webp": "image/webp",
  ".swf": "application/x-shockwave-flash",
};

/** Les fiches (/encyclopedia/items/42/, /characters/4007/Nom/) n'existent pas en fichier : c'est la page de la rubrique. */
function rewrite(urlPath) {
  if (/^\/guilds\/\d+\/\d+\/?$/.test(urlPath)) return "/guilds/";
  if (/^\/characters\/\d+\/[^/]+\/?$/.test(urlPath)) return "/characters/";
  const sheet = urlPath.match(/^\/encyclopedia\/(monsters|items|sets|dungeons)\/\d+\/?$/);
  return sheet ? `/encyclopedia/${sheet[1]}/` : urlPath;
}

async function proxyApi(request, response) {
  if (!apiUrl) {
    response.writeHead(502, { "content-type": "application/json" });
    response.end(JSON.stringify({ error: "unreachable" }));
    return;
  }
  try {
    const upstream = await fetch(new URL(request.url, apiUrl), { method: request.method, headers: {
      accept: request.headers.accept ?? "*/*", cookie: request.headers.cookie ?? "",
      "content-type": request.headers["content-type"] ?? "" },
      body: ["GET", "HEAD"].includes(request.method) ? undefined : request, duplex: "half" });
    response.writeHead(upstream.status, { "content-type": upstream.headers.get("content-type") ?? "application/json" });
    response.end(Buffer.from(await upstream.arrayBuffer()));
  } catch {
    response.writeHead(502, { "content-type": "application/json" });
    response.end(JSON.stringify({ error: "unreachable" }));
  }
}

async function resolve(urlPath, root) {
  const file = path.join(root, path.normalize(decodeURIComponent(urlPath)).replace(/^([/\\])+/, ""));
  if (!file.startsWith(root)) return null;
  try {
    const info = await stat(file);
    return info.isDirectory() ? resolve(path.join(urlPath, "index.html"), root) : file;
  } catch {
    return null;
  }
}

createServer(async (request, response) => {
  const urlPath = new URL(request.url, "http://localhost").pathname;
  if (urlPath.startsWith("/api/")) {
    await proxyApi(request, response);
    return;
  }
  const file = imagesRoot && urlPath.startsWith("/images/") ? await resolve(urlPath.slice("/images".length), imagesRoot)
    : await resolve(rewrite(urlPath), root);
  if (!file) {
    response.writeHead(404, { "content-type": TYPES[".html"] });
    response.end(await readFile(path.join(root, "404.html")));
    return;
  }
  response.writeHead(200, { "content-type": TYPES[path.extname(file)] ?? "application/octet-stream" });
  response.end(await readFile(file));
}).listen(port, () => console.log(`http://localhost:${port}`));
