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

module.exports = {
  normalizeBaseDomain,
  normalizePublicScheme,
};
