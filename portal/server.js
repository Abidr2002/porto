"use strict";

const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");

const { normalizeBaseDomain, normalizePublicScheme } = require("./lib/config");
const {
  createProjectCatalog,
  createFileMetadataLoader,
} = require("./lib/catalog");
const { createPortalHandler } = require("./lib/http");
const {
  createFileProfileLoader,
  createProfileStore,
} = require("./lib/profile");
const {
  createTraefikRouterAdapter,
  parseIgnoredSubdomains,
} = require("./lib/traefik-adapter");

function loadConfig(env = process.env) {
  return {
    PORT: Number(env.PORT || 3000),
    BASE_DOMAIN: normalizeBaseDomain(env.BASE_DOMAIN),
    PUBLIC_SCHEME: normalizePublicScheme(env.PUBLIC_SCHEME),
    TRAEFIK_API_URL:
      env.TRAEFIK_API_URL || "http://traefik:8080/api/http/routers",
    IGNORED_SUBDOMAINS: parseIgnoredSubdomains(env.IGNORED_SUBDOMAINS),
    PORTFOLIO_OWNER: env.PORTFOLIO_OWNER || "My Portfolio",
    PORTFOLIO_TAGLINE:
      env.PORTFOLIO_TAGLINE ||
      "Kumpulan project & eksperimen yang berjalan dalam satu ekosistem.",
  };
}

function resolveDefaultPublicDir() {
  const distDir = path.resolve(__dirname, "dist");
  if (fs.existsSync(path.join(distDir, "index.html"))) {
    return distDir;
  }
  return path.resolve(__dirname, "public");
}

function createPortalServer(options = {}) {
  const config = loadConfig(options.env);
  const publicDir = options.publicDir || resolveDefaultPublicDir();
  const projectsFile =
    options.projectsFile || path.resolve(__dirname, "projects.json");
  const profileFile =
    options.profileFile || path.resolve(__dirname, "profile.json");

  const catalog =
    options.catalog ||
    createProjectCatalog({
      loadRouters:
        options.loadRouters ||
        createTraefikRouterAdapter({
          traefikApiUrl: config.TRAEFIK_API_URL,
          baseDomain: config.BASE_DOMAIN,
          ignoredSubdomains: config.IGNORED_SUBDOMAINS,
        }),
      loadMetadata:
        options.loadMetadata || createFileMetadataLoader(projectsFile),
      config,
    });

  const profileStore =
    options.profileStore ||
    createProfileStore({
      loadProfile:
        options.loadProfile || createFileProfileLoader(profileFile),
      config,
    });

  const handler = createPortalHandler({
    catalog,
    profileStore,
    publicDir,
    baseDomain: config.BASE_DOMAIN,
    publicScheme: config.PUBLIC_SCHEME,
    owner: config.PORTFOLIO_OWNER,
  });
  const server = http.createServer(handler);
  return { server, handler, catalog, profileStore, config };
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
  loadConfig,
};
