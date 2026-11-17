"use strict";

function isValidProjectSlug(slug) {
  return (
    typeof slug === "string" &&
    slug.length > 0 &&
    !slug.includes(".") &&
    /^[a-z0-9](?:[a-z0-9_-]*[a-z0-9])?$/i.test(slug)
  );
}

/**
 * Extract a valid single-label ProjectSlug from a host matching `<slug>.<baseDomain>`.
 */
function extractProjectSlugFromHost(host, baseDomain) {
  if (typeof host !== "string" || typeof baseDomain !== "string") return null;
  const normalizedHost = host.trim().toLowerCase();
  const normalizedDomain = baseDomain.trim().toLowerCase();
  if (!normalizedHost || !normalizedDomain) return null;
  const suffix = `.${normalizedDomain}`;
  if (!normalizedHost.endsWith(suffix)) return null;
  const slug = normalizedHost.slice(0, -suffix.length);
  if (!isValidProjectSlug(slug)) return null;
  return slug;
}

module.exports = {
  isValidProjectSlug,
  extractProjectSlugFromHost,
};
