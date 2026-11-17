"use strict";

const http = require("node:http");
const path = require("node:path");

const {
  createProjectCatalog,
  createFileMetadataLoader,
} = require("./lib/catalog");
const { createPortalHandler } = require("./lib/http");

function loadConfig(env = process.env) {
  return {
    PORT: Number(env.PORT || 3000),
    BASE_DOMAIN: (env.BASE_DOMAIN || "localhost").toLowerCase(),
    PUBLIC_SCHEME: env.PUBLIC_SCHEME || "http",
    TRAEFIK_API_URL:
      env.TRAEFIK_API_URL || "http://traefik:8080/api/http/routers",
    PORTFOLIO_OWNER: env.PORTFOLIO_OWNER || "My Portfolio",
    PORTFOLIO_TAGLINE:
      env.PORTFOLIO_TAGLINE ||
      "Kumpulan project & eksperimen yang berjalan dalam satu ekosistem.",
  };
}

function createTraefikRouterLoader(traefikApiUrl) {
  return async function fetchTraefikRouters() {
    try {
      const res = await fetch(traefikApiUrl, {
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
  };
}

function createPortalServer(options = {}) {
  const config = loadConfig(options.env);
  const publicDir = options.publicDir || path.resolve(__dirname, "public");
  const projectsFile =
    options.projectsFile || path.resolve(__dirname, "projects.json");

  const catalog =
    options.catalog ||
    createProjectCatalog({
      loadRouters:
        options.loadRouters || createTraefikRouterLoader(config.TRAEFIK_API_URL),
      loadMetadata:
        options.loadMetadata || createFileMetadataLoader(projectsFile),
      config,
    });

  const handler = createPortalHandler({
    catalog,
    publicDir,
    baseDomain: config.BASE_DOMAIN,
    publicScheme: config.PUBLIC_SCHEME,
    owner: config.PORTFOLIO_OWNER,
  });
  const server = http.createServer(handler);
  return { server, handler, catalog, config };
}

if (require.main === module) {
  const { server, config } = createPortalServer();
  server.listen(config.PORT, "0.0.0.0", () => {
    console.log(
      `Portal listening on :${config.PORT} (BASE_DOMAIN=${config.BASE_DOMAIN})`
    );
  });
}

module.exports = {
  createPortalHandler,
  createPortalServer,
  createProjectCatalog,
  createFileMetadataLoader,
  createTraefikRouterLoader,
  loadConfig,
};
