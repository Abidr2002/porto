# 0002. Collapse fallback into portal

Status: accepted

The standalone `fallback` Nginx container duplicated `portal` stylesheet tokens and guessed the root domain client-side via `parts.slice(1)` (breaking bare domains such as `portfolio.com` into `com`).

We delete `fallback/` and the `fallback` service from `docker-compose.yml`, add a low-priority catch-all router (`portal-fallback`, `priority=1`) pointing to `portal`, and have `portal` dispatch on `Host`: `/health` always succeeds, `BASE_DOMAIN` serves the portfolio hub, and unmatched hosts return an HTML 404 `FallbackPage` referencing `${PUBLIC_SCHEME}://${BASE_DOMAIN}` (enriched with `title` and `repo` when the `ProjectSlug` exists as an offline, non-hidden entry in `ProjectCatalog`).

## Consequences

- Shared fallback styling is served at `/__kompilasi/styles.css` to reuse `portal` design tokens without colliding with a project's `/styles.css`.
- Requesting `/api/projects` or static assets on an unmatched host yields the 404 `FallbackPage` rather than exposing hub endpoints on project subdomains.
