"use strict";

const fs = require("node:fs/promises");

const INFRA_ROUTERS = new Set([
  "portal@docker",
  "www-redirect@docker",
  "fallback@docker",
]);

const DEFAULT_DESCRIPTION = {
  online: "Project aktif yang terdeteksi otomatis oleh reverse proxy.",
  offline: "Project sedang dalam mode tidur/offline.",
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

function isValidProjectSlug(slug) {
  return (
    typeof slug === "string" &&
    slug.length > 0 &&
    !slug.includes(".") &&
    /^[a-z0-9](?:[a-z0-9_-]*[a-z0-9])?$/i.test(slug)
  );
}

function buildPortfolioProject({
  slug,
  host,
  meta = {},
  status,
  router = null,
  publicScheme,
}) {
  return {
    slug,
    host,
    url: `${publicScheme}://${host}`,
    title: meta.title || formatTitle(slug),
    description: meta.description || DEFAULT_DESCRIPTION[status],
    category: meta.category || "Web App",
    tags: Array.isArray(meta.tags) ? meta.tags : [],
    repo: meta.repo || null,
    featured: Boolean(meta.featured),
    status,
    router,
  };
}

function normalizeConfig(config = {}) {
  const baseDomain = String(
    config.BASE_DOMAIN || config.baseDomain || "localhost"
  ).toLowerCase();
  const publicScheme = String(
    config.PUBLIC_SCHEME || config.publicScheme || "http"
  );
  const owner = String(
    config.PORTFOLIO_OWNER || config.owner || "My Portfolio"
  );
  const tagline = String(
    config.PORTFOLIO_TAGLINE ||
      config.tagline ||
      "Kumpulan project & eksperimen yang berjalan dalam satu ekosistem."
  );

  return { baseDomain, publicScheme, owner, tagline };
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function createFileMetadataLoader(filePath) {
  return async function loadMetadataFromFile() {
    let raw;
    try {
      raw = await fs.readFile(filePath, "utf8");
    } catch (err) {
      if (err && err.code === "ENOENT") {
        return {};
      }
      throw err;
    }

    const parsed = JSON.parse(raw);
    if (!isPlainObject(parsed)) {
      throw new Error(`Invalid metadata root in ${filePath}: expected an object`);
    }
    if (parsed.projects !== undefined && !isPlainObject(parsed.projects)) {
      throw new Error(
        `Invalid "projects" field in ${filePath}: expected an object`
      );
    }

    return parsed.projects || {};
  };
}

function normalizeMetadataMap(rawMetadata) {
  const metadataBySlug = new Map();
  if (!isPlainObject(rawMetadata)) {
    return metadataBySlug;
  }

  for (const [rawSlug, meta] of Object.entries(rawMetadata)) {
    if (!isValidProjectSlug(rawSlug) || !isPlainObject(meta)) {
      continue;
    }
    metadataBySlug.set(rawSlug.toLowerCase(), meta);
  }

  return metadataBySlug;
}

function compareProjects(a, b) {
  if (a.status !== b.status) return a.status === "online" ? -1 : 1;
  if (a.featured !== b.featured) return a.featured ? -1 : 1;
  return a.title.localeCompare(b.title);
}

async function readMetadataSafely(loadMetadata) {
  if (typeof loadMetadata !== "function") {
    return { rawMetadata: {}, metadataOk: true, metadataError: null };
  }

  try {
    const rawMetadata = await loadMetadata();
    return {
      rawMetadata: rawMetadata || {},
      metadataOk: true,
      metadataError: null,
    };
  } catch (err) {
    if (err && err.code === "ENOENT") {
      return { rawMetadata: {}, metadataOk: true, metadataError: null };
    }
    const message = err && err.message ? err.message : String(err);
    console.warn(`Failed to load project metadata: ${message}`);
    return { rawMetadata: {}, metadataOk: false, metadataError: message };
  }
}

async function readRoutersSafely(loadRouters) {
  if (typeof loadRouters !== "function") {
    return { ok: false, routers: [] };
  }

  try {
    const result = await loadRouters();
    return {
      ok: Boolean(result?.ok),
      routers: Array.isArray(result?.routers) ? result.routers : [],
    };
  } catch {
    return { ok: false, routers: [] };
  }
}

function createProjectCatalog({
  loadRouters,
  loadMetadata,
  config = {},
  now = () => new Date(),
}) {
  const { baseDomain, publicScheme, owner, tagline } = normalizeConfig(config);
  const domainSuffix = `.${baseDomain}`;

  async function getSnapshot() {
    const [{ rawMetadata, metadataOk, metadataError }, traefik] =
      await Promise.all([
        readMetadataSafely(loadMetadata),
        readRoutersSafely(loadRouters),
      ]);

    const metadataBySlug = normalizeMetadataMap(rawMetadata);
    const seenSlugs = new Set();
    const projects = [];
    const routers = traefik.routers;

    for (const router of routers) {
      if (!router || router.status !== "enabled") continue;
      if (router.provider === "internal" || router.service === "api@internal") {
        continue;
      }
      if (INFRA_ROUTERS.has(router.name)) continue;

      const hosts = extractHosts(router.rule);
      for (const host of hosts) {
        if (host === baseDomain || host === `www.${baseDomain}`) continue;
        if (!host.endsWith(domainSuffix)) continue;

        const slug = host.slice(0, -domainSuffix.length);
        if (!isValidProjectSlug(slug) || seenSlugs.has(slug)) continue;

        const meta = metadataBySlug.get(slug) || {};
        if (meta.hidden === true) continue;

        seenSlugs.add(slug);
        projects.push(
          buildPortfolioProject({
            slug,
            host,
            meta,
            status: "online",
            router: router.name ?? null,
            publicScheme,
          })
        );
      }
    }

    for (const [slug, meta] of metadataBySlug.entries()) {
      if (meta.hidden === true || meta.showWhenOffline !== true) {
        continue;
      }
      if (seenSlugs.has(slug)) continue;

      seenSlugs.add(slug);
      projects.push(
        buildPortfolioProject({
          slug,
          host: `${slug}.${baseDomain}`,
          meta,
          status: "offline",
          router: null,
          publicScheme,
        })
      );
    }

    projects.sort(compareProjects);

    const timestamp = now();
    const updatedAt =
      timestamp instanceof Date
        ? timestamp.toISOString()
        : new Date(timestamp).toISOString();

    return {
      owner,
      tagline,
      baseDomain,
      publicScheme,
      traefikConnected: Boolean(traefik?.ok),
      metadataOk,
      metadataError,
      updatedAt,
      projects,
    };
  }

  return { getSnapshot };
}

module.exports = {
  createProjectCatalog,
  createFileMetadataLoader,
};
