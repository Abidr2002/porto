"use strict";

const fs = require("node:fs/promises");
const path = require("node:path");

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
};

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(body);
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
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Not Found");
  }
}

function createPortalHandler({ catalog, publicDir }) {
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

    if (rawPath === "/api/projects") {
      const payload = await catalog.getSnapshot();
      sendJson(res, 200, payload);
      return;
    }

    await serveStatic(rawPath, publicDir, res);
  };
}

module.exports = {
  createPortalHandler,
};
