"use strict";

const fs = require("node:fs/promises");
const {
  normalizeBaseDomain,
  normalizePublicScheme,
  sanitizeHttpUrl,
  sanitizeMediaSrc,
} = require("./config");
const { isValidProjectSlug } = require("./slug");

const DEFAULT_DESCRIPTION = {
  online: "Project aktif yang terdeteksi otomatis oleh reverse proxy.",
  offline: "Project sedang dalam mode tidur/offline.",
  standalone: "Aplikasi atau proyek independen yang terdokumentasi di portofolio.",
};

const STANDALONE_KINDS = new Set(["mobile", "external"]);
const STATUS_RANK = {
  online: 0,
  standalone: 1,
  offline: 2,
};

function formatTitle(slug) {
  return slug
    .split(/[-_]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function buildPortfolioProject({
  slug,
  host,
  meta = {},
  status,
  router = null,
  publicScheme,
}) {
  const isStandalone = status === "standalone";
  const resolvedUrl = isStandalone
    ? sanitizeHttpUrl(meta.liveUrl)
    : `${publicScheme}://${host}`;

  const project = {
    slug,
    host: isStandalone ? null : host,
    url: resolvedUrl,
    title: meta.title || formatTitle(slug),
    description: meta.description || DEFAULT_DESCRIPTION[status],
    category: meta.category || "Web App",
    tags: Array.isArray(meta.tags) ? meta.tags : [],
    repo: meta.repo || null,
    featured: Boolean(meta.featured),
    status,
    router,
  };

  if (Object.keys(meta).length > 0) {
    project.defined = true;
  }
  if (typeof meta.kind === "string" && meta.kind.trim()) {
    project.kind = meta.kind.trim().toLowerCase();
  }
  if (meta.year !== undefined && meta.year !== null && String(meta.year).trim()) {
    project.year = String(meta.year).trim();
  }
  if (Array.isArray(meta.screenshots) && meta.screenshots.length > 0) {
    const safeScreenshots = meta.screenshots
      .filter((shot) => isPlainObject(shot))
      .map((shot) => {
        const safeSrc = sanitizeMediaSrc(shot.src);
        return safeSrc ? { ...shot, src: safeSrc } : null;
      })
      .filter(Boolean);
    if (safeScreenshots.length > 0) {
      project.screenshots = safeScreenshots;
    }
  }
  if (isPlainObject(meta.locales)) {
    project.locales = meta.locales;
  }

  return project;
}

function normalizeConfig(config = {}) {
  const baseDomain = normalizeBaseDomain(
    config.BASE_DOMAIN || config.baseDomain
  );
  const publicScheme = normalizePublicScheme(
    config.PUBLIC_SCHEME || config.publicScheme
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
  const rankA = STATUS_RANK[a.status] ?? 99;
  const rankB = STATUS_RANK[b.status] ?? 99;
  if (rankA !== rankB) return rankA - rankB;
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
    return { ok: false, routes: [] };
  }

  try {
    const result = await loadRouters();
    return {
      ok: Boolean(result?.ok),
      routes: Array.isArray(result?.routes) ? result.routes : [],
    };
  } catch {
    return { ok: false, routes: [] };
  }
}

function createProjectCatalog({
  loadRouters,
  loadMetadata,
  config = {},
  now = () => new Date(),
}) {
  const { baseDomain, publicScheme, owner, tagline } = normalizeConfig(config);

  async function getSnapshot() {
    const [{ rawMetadata, metadataOk, metadataError }, traefik] =
      await Promise.all([
        readMetadataSafely(loadMetadata),
        readRoutersSafely(loadRouters),
      ]);

    const metadataBySlug = normalizeMetadataMap(rawMetadata);
    const seenSlugs = new Set();
    const projects = [];

    for (const route of traefik.routes) {
      if (!route || typeof route !== "object") continue;

      const slug =
        typeof route.slug === "string" ? route.slug.trim().toLowerCase() : "";
      if (!isValidProjectSlug(slug) || seenSlugs.has(slug)) continue;

      const host =
        typeof route.host === "string" && route.host.trim()
          ? route.host.trim().toLowerCase()
          : `${slug}.${baseDomain}`;

      const meta = metadataBySlug.get(slug) || {};
      if (meta.hidden === true) continue;

      seenSlugs.add(slug);
      projects.push(
        buildPortfolioProject({
          slug,
          host,
          meta,
          status: "online",
          router: route.routerName ?? null,
          publicScheme,
        })
      );
    }

    for (const [slug, meta] of metadataBySlug.entries()) {
      const normalizedKind =
        typeof meta.kind === "string" ? meta.kind.trim().toLowerCase() : "";
      const isStandalone = STANDALONE_KINDS.has(normalizedKind);
      if (meta.hidden === true) continue;
      if (!isStandalone && meta.showWhenOffline !== true) {
        continue;
      }
      if (seenSlugs.has(slug)) continue;

      seenSlugs.add(slug);
      projects.push(
        buildPortfolioProject({
          slug,
          host: isStandalone ? null : `${slug}.${baseDomain}`,
          meta,
          status: isStandalone ? "standalone" : "offline",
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
