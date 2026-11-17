"use strict";

function isValidProjectSlug(slug) {
  return (
    typeof slug === "string" &&
    slug.length > 0 &&
    !slug.includes(".") &&
    /^[a-z0-9](?:[a-z0-9_-]*[a-z0-9])?$/i.test(slug)
  );
}

module.exports = {
  isValidProjectSlug,
};
