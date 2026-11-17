"use strict";

const { isValidProjectSlug } = require("./slug");

function extractHosts(rule) {
  if (typeof rule !== "string") return [];
  const hosts = new Set();
  const hostCallRegex = /\bHost\(([^)]+)\)/g;
  let callMatch;
  while ((callMatch = hostCallRegex.exec(rule)) !== null) {
    const argRegex = /`([^`]+)`|'([^']+)'|"([^"]+)"/g;
    let argMatch;
    while ((argMatch = argRegex.exec(callMatch[1])) !== null) {
      const raw = argMatch[1] ?? argMatch[2] ?? argMatch[3];
      const cleaned = raw.trim().toLowerCase();
      if (cleaned) hosts.add(cleaned);
    }
  }
  return Array.from(hosts);
}

function parseIgnoredSubdomains(value) {
  if (!value) return [];
  const items =
    typeof value === "string"
      ? value.split(",")
      : typeof value[Symbol.iterator] === "function"
        ? Array.from(value)
        : [];
  const normalized = new Set();
  for (const item of items) {
    if (typeof item !== "string") continue;
    const cleaned = item.trim().toLowerCase();
    if (cleaned) normalized.add(cleaned);
  }
  return Array.from(normalized);
}

function createTraefikRouterAdapter({
  traefikApiUrl = "http://traefik:8080/api/http/routers",
  baseDomain = "localhost",
  ignoredSubdomains = [],
  timeoutMs = 2500,
} = {}) {
  const normalizedBaseDomain = String(baseDomain || "localhost")
    .trim()
    .toLowerCase();
  const domainSuffix = `.${normalizedBaseDomain}`;
  const ignoredSet = new Set(parseIgnoredSubdomains(ignoredSubdomains));
  const effectiveTimeoutMs =
    Number.isFinite(timeoutMs) && timeoutMs > 0 ? timeoutMs : 2500;

  return async function loadRouters() {
    let data;
    try {
      const res = await fetch(traefikApiUrl, {
        signal: AbortSignal.timeout(effectiveTimeoutMs),
      });
      if (!res.ok) {
        return { ok: false, routes: [] };
      }
      data = await res.json();
    } catch {
      return { ok: false, routes: [] };
    }

    if (!Array.isArray(data)) {
      return { ok: false, routes: [] };
    }

    const routes = [];
    const wwwHost = `www.${normalizedBaseDomain}`;

    for (const router of data) {
      if (!router || typeof router !== "object") continue;
      if (router.status !== "enabled") continue;
      if (router.provider === "internal" || router.service === "api@internal") {
        continue;
      }

      for (const host of extractHosts(router.rule)) {
        if (host === normalizedBaseDomain || host === wwwHost) continue;
        if (!host.endsWith(domainSuffix)) continue;
        const slug = host.slice(0, -domainSuffix.length);
        if (!isValidProjectSlug(slug) || ignoredSet.has(slug)) continue;
        routes.push({
          routerName: router.name ?? null,
          slug,
          host,
        });
      }
    }

    return { ok: true, routes };
  };
}

module.exports = {
  createTraefikRouterAdapter,
  parseIgnoredSubdomains,
};
