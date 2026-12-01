"use strict";

/**
 * Normalize a configured base domain to lowercase, defaulting empty or whitespace values to "localhost".
 */
function normalizeBaseDomain(baseDomain) {
  const trimmed = String(baseDomain ?? "").trim().toLowerCase();
  return trimmed || "localhost";
}

/**
 * Normalize a configured public URL scheme to "http" or "https", defaulting to "http".
 */
function normalizePublicScheme(publicScheme) {
  return String(publicScheme ?? "").trim().toLowerCase() === "https"
    ? "https"
    : "http";
}

/**
 * Validate and normalize an HTTP/HTTPS URL, returning null for unsafe or malformed values.
 */
function sanitizeHttpUrl(rawUrl) {
  if (typeof rawUrl !== "string") return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return parsed.href;
  } catch {
    return null;
  }
}

/**
 * Validate and normalize an image/media source (http/https URL or root-relative path), returning null otherwise.
 */
function sanitizeMediaSrc(rawSrc) {
  if (typeof rawSrc !== "string") return null;
  const trimmed = rawSrc.trim();
  if (!trimmed) return null;
  if (
    trimmed.startsWith("/") &&
    !/^\/[\\/]/.test(trimmed) &&
    !/\s/.test(trimmed)
  ) {
    return trimmed;
  }
  return sanitizeHttpUrl(trimmed);
}

module.exports = {
  normalizeBaseDomain,
  normalizePublicScheme,
  sanitizeHttpUrl,
  sanitizeMediaSrc,
};
