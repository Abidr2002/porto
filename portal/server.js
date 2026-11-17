"use strict";

const http = require("node:http");
const fs = require("node:fs/promises");
const path = require("node:path");

const PORT = Number(process.env.PORT || 3000);
const BASE_DOMAIN = (process.env.BASE_DOMAIN || "localhost").toLowerCase();
const PUBLIC_SCHEME = process.env.PUBLIC_SCHEME || "http";
const TRAEFIK_API_URL =
  process.env.TRAEFIK_API_URL || "http://traefik:8080/api/http/routers";
const PORTFOLIO_OWNER = process.env.PORTFOLIO_OWNER || "My Portfolio";
const PORTFOLIO_TAGLINE =
  process.env.PORTFOLIO_TAGLINE ||
  "Kumpulan project & eksperimen yang berjalan dalam satu ekosistem.";

const PUBLIC_DIR = path.resolve(__dirname, "public");
const PROJECTS_FILE = path.resolve(__dirname, "projects.json");

const INFRA_ROUTERS = new Set([
  "portal@docker",
  "www-redirect@docker",
  "fallback@docker",
]);

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
};

function formatTitle(slug) {
  return slug
    .split(/[-_]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function extractHosts(rule) {
  if (typeof rule !== "string") return [];
  const hosts = [];
  const hostCallRegex = /Host\(([^)]+)\)/g;
  let callMatch;
  while ((callMatch = hostCallRegex.exec(rule)) !== null) {
    const argRegex = /`([^`]+)`/g;
    let argMatch;
    while ((argMatch = argRegex.exec(callMatch[1])) !== null) {
      const cleaned = argMatch[1].trim().toLowerCase();
      if (cleaned) hosts.push(cleaned);
    }
  }
  return hosts;
}

async function loadMetadata() {
  try {
    const raw = await fs.readFile(PROJECTS_FILE, "utf8");
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed.projects === "object" ? parsed.projects : {};
  } catch {
    return {};
  }
}

async function fetchTraefikRouters() {
  try {
    const res = await fetch(TRAEFIK_API_URL, {
      signal: AbortSignal.timeout(2500),
    });
    if (!res.ok) {
      return { ok: false, routers: [] };
    }
    const data = await res.json();
    return { ok: true, routers: Array.isArray(data) ? data : [] };
  } catch {
    return { ok: false, routers: [] };
  }
}

async function buildProjectsPayload() {
  const [metadataMap, traefik] = await Promise.all([
    loadMetadata(),
    fetchTraefikRouters(),
  ]);

  const seenSlugs = new Set();
  const projects = [];
  const domainSuffix = `.${BASE_DOMAIN}`;

  for (const router of traefik.routers) {
    if (!router || router.status !== "enabled") continue;
    if (router.provider === "internal" || router.service === "api@internal") {
      continue;
    }
    if (INFRA_ROUTERS.has(router.name)) continue;

    const hosts = extractHosts(router.rule);
    for (const host of hosts) {
      if (host === BASE_DOMAIN || host === `www.${BASE_DOMAIN}`) continue;
      if (!host.endsWith(domainSuffix)) continue;

      const slug = host.slice(0, -domainSuffix.length);
      if (!slug || seenSlugs.has(slug)) continue;

      const meta = metadataMap[slug] || metadataMap[host] || {};
      if (meta.hidden === true) continue;

      seenSlugs.add(slug);
      projects.push({
        slug,
        host,
        url: `${PUBLIC_SCHEME}://${host}`,
        title: meta.title || formatTitle(slug),
        description:
          meta.description ||
          "Project aktif yang terdeteksi otomatis oleh reverse proxy.",
        category: meta.category || "Web App",
        tags: Array.isArray(meta.tags) ? meta.tags : [],
        repo: meta.repo || null,
        featured: Boolean(meta.featured),
        status: "online",
        router: router.name,
      });
    }
  }

  for (const [slug, meta] of Object.entries(metadataMap)) {
    if (!meta || meta.hidden === true || meta.showWhenOffline !== true) {
      continue;
    }
    if (seenSlugs.has(slug)) continue;

    const host = slug.includes(".") ? slug : `${slug}.${BASE_DOMAIN}`;
    seenSlugs.add(slug);
    projects.push({
      slug,
      host,
      url: `${PUBLIC_SCHEME}://${host}`,
      title: meta.title || formatTitle(slug),
      description: meta.description || "Project sedang dalam mode tidur/offline.",
      category: meta.category || "Web App",
      tags: Array.isArray(meta.tags) ? meta.tags : [],
      repo: meta.repo || null,
      featured: Boolean(meta.featured),
      status: "offline",
      router: null,
    });
  }

  projects.sort((a, b) => {
    if (a.status !== b.status) return a.status === "online" ? -1 : 1;
    if (a.featured !== b.featured) return a.featured ? -1 : 1;
    return a.title.localeCompare(b.title);
  });

  return {
    owner: PORTFOLIO_OWNER,
    tagline: PORTFOLIO_TAGLINE,
    baseDomain: BASE_DOMAIN,
    publicScheme: PUBLIC_SCHEME,
    traefikConnected: traefik.ok,
    updatedAt: new Date().toISOString(),
    projects,
  };
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(body);
}

async function serveStatic(reqPath, res) {
  const cleanPath = reqPath === "/" ? "/index.html" : reqPath;
  const resolved = path.resolve(PUBLIC_DIR, `.${cleanPath}`);

  if (resolved !== PUBLIC_DIR && !resolved.startsWith(`${PUBLIC_DIR}${path.sep}`)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }

  try {
    const data = await fs.readFile(resolved);
    const ext = path.extname(resolved).toLowerCase();
    res.writeHead(200, {
      "Content-Type": MIME_TYPES[ext] || "application/octet-stream",
    });
    res.end(data);
  } catch {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Not Found");
  }
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);

  if (url.pathname === "/health") {
    sendJson(res, 200, { ok: true });
    return;
  }

  if (url.pathname === "/api/projects") {
    const payload = await buildProjectsPayload();
    sendJson(res, 200, payload);
    return;
  }

  await serveStatic(url.pathname, res);
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Portal listening on :${PORT} (BASE_DOMAIN=${BASE_DOMAIN})`);
});
