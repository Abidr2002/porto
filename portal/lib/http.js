"use strict";

const fs = require("node:fs/promises");
const path = require("node:path");
const {
  normalizeBaseDomain,
  normalizePublicScheme,
  sanitizeHttpUrl,
} = require("./config");
const { extractProjectSlugFromHost } = require("./slug");

const DEFAULT_STYLES_PATH = path.resolve(__dirname, "..", "public", "styles.css");

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ico": "image/x-icon",
};

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function normalizeHostHeader(req) {
  const rawHeader = req.headers["x-forwarded-host"] || req.headers.host || "";
  const firstValue = Array.isArray(rawHeader) ? rawHeader[0] : String(rawHeader);
  return firstValue
    .split(",")[0]
    .trim()
    .toLowerCase()
    .replace(/:\d+$/, "");
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(body);
}

function sendHtml(res, statusCode, html) {
  res.writeHead(statusCode, {
    "Content-Type": "text/html; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(html);
}

async function findOfflineProject(catalog, requestHost, baseDomain) {
  const slug = extractProjectSlugFromHost(requestHost, baseDomain);
  if (!slug || !catalog || typeof catalog.getSnapshot !== "function") {
    return null;
  }

  try {
    const snapshot = await catalog.getSnapshot();
    const projects = Array.isArray(snapshot?.projects) ? snapshot.projects : [];
    return (
      projects.find((project) => {
        // ProjectCatalog already omits hidden entries; keep this guard for custom catalogs.
        if (!project || project.hidden === true) return false;
        if (project.status !== "offline") return false;
        const projectSlug = String(project.slug || "").toLowerCase();
        return projectSlug === slug;
      }) || null
    );
  } catch {
    return null;
  }
}

function renderFallbackPage({
  requestHost,
  baseDomain,
  publicScheme,
  owner = "My Portfolio",
  offlineProject = null,
}) {
  const displayHost = requestHost || "subdomain ini";
  const hubUrl = `${publicScheme}://${baseDomain}/`;
  const escapedHost = escapeHtml(displayHost);
  const escapedHubUrl = escapeHtml(hubUrl);
  const escapedOwner = escapeHtml(owner);

  const safeRepoUrl = offlineProject
    ? sanitizeHttpUrl(offlineProject.repo)
    : null;
  const pageTitle = offlineProject
    ? `${escapeHtml(offlineProject.title)} • Sedang Offline`
    : "Project Tidak Ditemukan";
  const badgeText = offlineProject
    ? "404 • Project Sedang Offline"
    : "404 • Subdomain Tidak Aktif";
  const headingText = offlineProject
    ? escapeHtml(offlineProject.title)
    : "Project belum tersedia atau sedang offline";
  const messageHtml = offlineProject
    ? `Project pada <span class="fallback-host">${escapedHost}</span> sedang dalam mode offline/tidur sementara.`
    : `Alamat <span class="fallback-host">${escapedHost}</span> belum terdaftar pada router aktif atau container project sedang dimatikan sementara.`;
  const repoActionHtml = safeRepoUrl
    ? `<a class="btn fallback-btn-secondary" href="${escapeHtml(safeRepoUrl)}" target="_blank" rel="noopener noreferrer">Lihat Repository</a>`
    : '<a class="btn fallback-btn-secondary" href="">Coba Muat Ulang</a>';

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${pageTitle} • ${escapedOwner}</title>
  <link rel="stylesheet" href="/__kompilasi/styles.css" />
</head>
<body class="fallback-page">
  <main class="fallback-card">
    <span class="fallback-badge">${badgeText}</span>
    <h1>${headingText}</h1>
    <p class="fallback-message">
      ${messageHtml}
    </p>
    <div class="fallback-actions">
      <a class="btn fallback-btn-primary" href="${escapedHubUrl}">Lihat Semua Portofolio</a>
      ${repoActionHtml}
    </div>
  </main>
</body>
</html>
`;
}

function extractRawPath(reqUrl) {
  const rawTarget = reqUrl || "/";
  if (rawTarget.startsWith("/")) {
    return rawTarget.split(/[?#]/)[0];
  }
  return new URL(rawTarget).pathname;
}

async function serveStatic(rawPath, publicDir, res) {
  let decodedPath;
  try {
    decodedPath = decodeURIComponent(rawPath);
  } catch {
    res.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Bad Request");
    return;
  }

  if (decodedPath.includes("\0")) {
    res.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Bad Request");
    return;
  }

  const cleanPath = decodedPath === "/" ? "/index.html" : decodedPath;
  const resolvedRoot = path.resolve(publicDir);
  const resolved = path.resolve(resolvedRoot, `.${cleanPath}`);

  if (
    resolved !== resolvedRoot &&
    !resolved.startsWith(`${resolvedRoot}${path.sep}`)
  ) {
    res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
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
    if (!path.extname(cleanPath) && !cleanPath.startsWith("/api/")) {
      try {
        const indexHtml = await fs.readFile(
          path.join(resolvedRoot, "index.html")
        );
        res.writeHead(200, {
          "Content-Type": MIME_TYPES[".html"],
        });
        res.end(indexHtml);
        return;
      } catch {
        // Fall through to 404 when index.html does not exist.
      }
    }

    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Not Found");
  }
}

async function serveSharedStyles(publicDir, res) {
  const candidates = [
    path.resolve(publicDir, "styles.css"),
    DEFAULT_STYLES_PATH,
  ];

  for (const filePath of candidates) {
    try {
      const data = await fs.readFile(filePath);
      res.writeHead(200, {
        "Content-Type": MIME_TYPES[".css"],
      });
      res.end(data);
      return;
    } catch (err) {
      if (err && err.code === "ENOENT") continue;
      throw err;
    }
  }

  res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
  res.end("Not Found");
}

function createPortalHandler({
  catalog,
  profileStore = null,
  publicDir,
  baseDomain = "localhost",
  publicScheme = "http",
  owner = "My Portfolio",
}) {
  const normalizedBaseDomain = normalizeBaseDomain(baseDomain);
  const normalizedPublicScheme = normalizePublicScheme(publicScheme);

  return async function handleRequest(req, res) {
    let rawPath;
    try {
      rawPath = extractRawPath(req.url);
    } catch {
      res.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Bad Request");
      return;
    }

    if (rawPath === "/health") {
      sendJson(res, 200, { ok: true });
      return;
    }

    if (rawPath === "/__kompilasi/styles.css") {
      await serveSharedStyles(publicDir, res);
      return;
    }

    const requestHost = normalizeHostHeader(req);
    if (requestHost !== normalizedBaseDomain) {
      const offlineProject = await findOfflineProject(
        catalog,
        requestHost,
        normalizedBaseDomain
      );
      const html = renderFallbackPage({
        requestHost,
        baseDomain: normalizedBaseDomain,
        publicScheme: normalizedPublicScheme,
        offlineProject,
        owner,
      });
      sendHtml(res, 404, html);
      return;
    }

    if (rawPath === "/api/projects") {
      const payload = await catalog.getSnapshot();
      sendJson(res, 200, payload);
      return;
    }

    if (rawPath === "/api/profile") {
      const payload =
        profileStore && typeof profileStore.getProfile === "function"
          ? await profileStore.getProfile()
          : {
              profileOk: true,
              profileError: null,
              profile: null,
            };
      sendJson(res, 200, payload);
      return;
    }

    await serveStatic(rawPath, publicDir, res);
  };
}

module.exports = {
  createPortalHandler,
};
