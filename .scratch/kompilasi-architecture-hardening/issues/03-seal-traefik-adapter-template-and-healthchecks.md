# 03: Seal Traefik router adapter, align PHP template URL, and add healthchecks

**What to build:** Isolate Traefik router fetching and `Host(...)` rule parsing inside a dedicated router adapter that filters out infrastructure routes structurally rather than hardcoding Compose router names, align the PHP/Laravel stack template's `APP_URL` with the shared domain variables, and add container healthchecks to both Traefik and the portal.

**Blocked by:** 01: Deepen ProjectCatalog and separate portal HTTP handler, 02: Replace fallback container with portal FallbackPage dispatch

**Status:** resolved

- [x] A dedicated Traefik router adapter owns HTTP router querying and `Host(...)` DSL parsing (including multiple host arguments) and passes normalized route entries across the seam to `ProjectCatalog`.
- [x] Hardcoded infrastructure router names (`INFRA_ROUTERS`) are removed; internal providers, catch-all routes without `Host(...)`, `BASE_DOMAIN`, `www.BASE_DOMAIN`, and optional `IGNORED_SUBDOMAINS` entries are excluded structurally.
- [x] Automated adapter tests verify DSL parsing, structural infrastructure exclusion, `IGNORED_SUBDOMAINS` filtering, and graceful handling of Traefik HTTP failures or timeouts.
- [x] The PHP/Laravel stack template defaults `APP_URL` using `${PUBLIC_SCHEME:-http}://${SUBDOMAIN:-project4}.${BASE_DOMAIN:-localhost}` while all four stack templates remain standalone and self-contained.
- [x] Traefik ping endpoint and Compose `healthcheck` directives for both the reverse proxy and portal containers are configured (with valid Compose syntax verified).

## Comments

- Resolved on `feat/kompilasi-architecture-hardening` (`bb2ee97` merged at `1ffaf60`, refined after `/code-review` in `a3ccd8e`).
