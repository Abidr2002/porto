# 02: Replace fallback container with portal FallbackPage dispatch

**What to build:** Remove the standalone fallback Nginx container and directory, add a low-priority catch-all reverse-proxy route to the portal container, and implement host-based dispatch in the portal HTTP handler so unmatched subdomain requests receive an authoritative HTML `404` `FallbackPage` that links back to the true root domain, reuses shared styling without path collisions, and enriches known offline `PortfolioProject` entries.

**Blocked by:** 01: Deepen ProjectCatalog and separate portal HTTP handler

**Status:** resolved

- [x] The standalone fallback container assets and Compose fallback service are deleted, and Compose routes low-priority catch-all traffic (`priority=1`) directly to the portal.
- [x] `/health` returns HTTP `200` regardless of the incoming `Host` header so internal container healthchecks always pass.
- [x] Requests whose `Host` (without port) matches `BASE_DOMAIN` serve the portfolio hub and `/api/projects`; requests for any other host return HTTP `404` `FallbackPage` HTML across non-health paths (including `/api/projects`).
- [x] `FallbackPage` renders `${PUBLIC_SCHEME}://${BASE_DOMAIN}` directly from server configuration (eliminating client-side `parts.slice(1)` domain guessing) and HTML-escapes all dynamic text.
- [x] When an unmatched host's `ProjectSlug` matches a non-hidden offline `PortfolioProject` in `ProjectCatalog`, `FallbackPage` displays its `title` and a sanitized HTTP/HTTPS repository link if present; unknown hosts show the generic inactive-subdomain message.
- [x] Shared fallback styling is served from the namespaced `/__kompilasi/styles.css` endpoint without duplicating design tokens or colliding with project asset paths.
- [x] HTTP handler tests verify host dispatch, `/health` host independence, `/__kompilasi/styles.css`, generic vs enriched `404` `FallbackPage`, and XSS escaping.

## Comments

- Resolved on `feat/kompilasi-architecture-hardening` (`d40659e` merged at `b52a50c`, refined after `/code-review` in `a3ccd8e`).
