"use strict";

const fs = require("node:fs/promises");

function isPlainObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

/**
 * Load owner profile JSON from disk, returning null when the file is absent.
 */
function createFileProfileLoader(filePath) {
  return async function loadProfileFromFile() {
    let raw;
    try {
      raw = await fs.readFile(filePath, "utf8");
    } catch (err) {
      if (err && err.code === "ENOENT") {
        return null;
      }
      throw err;
    }

    const parsed = JSON.parse(raw);
    if (!isPlainObject(parsed)) {
      throw new Error(`Invalid profile root in ${filePath}: expected an object`);
    }
    return parsed;
  };
}

/**
 * Build a resilient store for OwnerProfile metadata with graceful fallback on missing or malformed JSON.
 */
function createProfileStore({ loadProfile, config = {} } = {}) {
  const fallbackName = String(
    config.PORTFOLIO_OWNER || config.owner || "Abid Romadhon"
  );

  async function getProfile() {
    if (typeof loadProfile !== "function") {
      return {
        profileOk: true,
        profileError: null,
        profile: {
          name: fallbackName,
          shortName: fallbackName,
          email: null,
          links: {},
          locales: {},
        },
      };
    }

    try {
      const loaded = await loadProfile();
      if (!loaded) {
        return {
          profileOk: true,
          profileError: null,
          profile: {
            name: fallbackName,
            shortName: fallbackName,
            email: null,
            links: {},
            locales: {},
          },
        };
      }

      return {
        profileOk: true,
        profileError: null,
        profile: loaded,
      };
    } catch (err) {
      if (err && err.code === "ENOENT") {
        return {
          profileOk: true,
          profileError: null,
          profile: {
            name: fallbackName,
            shortName: fallbackName,
            email: null,
            links: {},
            locales: {},
          },
        };
      }

      const message = err && err.message ? err.message : String(err);
      console.warn(`Failed to load owner profile: ${message}`);
      return {
        profileOk: false,
        profileError: message,
        profile: {
          name: fallbackName,
          shortName: fallbackName,
          email: null,
          links: {},
          locales: {},
        },
      };
    }
  }

  return { getProfile };
}

module.exports = {
  createFileProfileLoader,
  createProfileStore,
};
