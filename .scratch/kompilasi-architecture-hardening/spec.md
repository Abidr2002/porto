# Kompilasi Architecture Hardening

Status: ready-for-agent

## Problem Statement

The portfolio infrastructure hub currently suffers from tight coupling, leaky seams, and zero automated test coverage across its portal, fallback routing, reverse-proxy discovery, and shell provisioning scripts:

- The portal server mixes environment loading, reverse-proxy HTTP calls, metadata file reading, duplicated online/offline `PortfolioProject` construction, and HTTP socket listening into a single untestable unit that silently swallows malformed metadata JSON.
- The standalone fallback container duplicates portal design tokens and guesses the root domain on the client by stripping the first hostname label, which breaks when a bare root domain is requested while offline or misrouted.
- Reverse-proxy discovery relies on a hardcoded set of Compose router names (`INFRA_ROUTERS`), leaks raw routing DSL parsing into catalog assembly, and leaves Compose templates with an inconsistent hardcoded `APP_URL` as well as missing container healthchecks for the proxy and portal.
- The database provisioning script executes `.env` via Bash `source`, causing unquoted `&` characters in Docker Compose environment values to break shell execution, emits unencoded passwords inside PostgreSQL connection URIs, passes root passwords on the MariaDB CLI, and lacks preflight validation in the setup script.

## Solution

Refactor the hub around clean, testable seams across four coordinated changes:

1. Isolate `ProjectCatalog` assembly behind injected router and metadata adapters, unify online and offline `PortfolioProject` construction under a strict single-label `ProjectSlug` contract, surface metadata faults explicitly while keeping live routing resilient, and separate HTTP request handling from TCP port binding.
2. Collapse the standalone fallback container into the portal so unmatched host requests return a server-rendered `404` `FallbackPage` using the authoritative configured root domain, shared styling without path collisions, and enriched offline `PortfolioProject` details when available.
3. Seal reverse-proxy discovery inside a dedicated adapter that translates router rules into normalized routes and filters out infrastructure routes structurally rather than by hardcoded Compose router names, while aligning the PHP/Laravel template URL and adding proxy and portal healthchecks.
4. Extract safe inert `.env` parsing, URI credential percent-encoding, secure MariaDB password passing, and preflight environment/configuration validation into a shared shell helper module consumed by the setup and database provisioning scripts.

## User Stories

1. As a portfolio maintainer, I want `ProjectCatalog` to assemble `PortfolioProject` entries through injected router and metadata adapters, so that catalog behavior can be verified in-memory without live Docker or Traefik instances.
2. As a portfolio maintainer, I want online and offline `PortfolioProject` construction unified into a single internal implementation, so that defaults, formatting, and metadata fields stay consistent across statuses.
3. As a portfolio maintainer, I want every key in project metadata to represent a single-label `ProjectSlug`, so that catalog configuration stays aligned with Cloudflare first-level wildcard SSL constraints.
4. As a portfolio maintainer, I want malformed project metadata to be logged and flagged in the catalog snapshot without taking down live project discovery, so that a syntax typo in metadata does not break the entire hub.
5. As a portfolio maintainer, I want missing optional metadata files to be treated cleanly as an empty metadata map rather than an error, so that auto-discovery works out of the box with zero manual configuration.
6. As a portfolio maintainer, I want the portal HTTP handler separated from server port binding, so that HTTP endpoints and host-dispatch behavior can be tested without opening a TCP listener.
7. As a portfolio maintainer, I want zero external npm dependencies added to the portal runtime, so that container builds remain fast, minimal, and reliant solely on Node's built-in test runner.
8. As a visitor hitting an inactive or unknown subdomain, I want a `404` `FallbackPage` served directly by the portal with the authoritative root domain link, so that the "View All Portfolios" link always points to the true hub domain even for bare-domain edge cases.
9. As a visitor hitting a known offline `PortfolioProject` subdomain, I want the `404` `FallbackPage` to display the project's title and repository link when not hidden, so that offline projects remain informative instead of showing a generic dead end.
10. As a portfolio maintainer, I want the standalone fallback Nginx container and directory removed completely, so that I no longer maintain duplicated CSS tokens or an extra container.
11. As a portfolio maintainer, I want shared fallback stylesheet tokens served under a namespaced internal path, so that fallback pages match the hub theme without colliding with any project's own stylesheet path.
12. As an operator or Compose healthcheck, I want the portal health endpoint to respond `200` regardless of the incoming `Host` header, so that container health checks work over loopback or internal container hostnames.
13. As a portfolio maintainer, I want unmatched subdomain requests to receive the `404` `FallbackPage` for all non-health paths including catalog endpoints, so that hub endpoints are never exposed on project subdomains.
14. As a portfolio maintainer, I want infrastructure routers excluded structurally by domain and rule shape rather than hardcoded router names, so that renaming routers in Compose never leaks infrastructure routes into `ProjectCatalog`.
15. As a portfolio maintainer, I want Traefik HTTP fetching and `Host(...)` DSL parsing isolated inside a dedicated router adapter, so that proxy rule syntax variations never leak into `ProjectCatalog`.
16. As a portfolio maintainer, I want to optionally configure ignored infrastructure subdomains via environment configuration, so that additional internal tools can be hosted without appearing in the public showcase.
17. As a portfolio maintainer, I want the PHP/Laravel project template to derive `APP_URL` from `PUBLIC_SCHEME`, `SUBDOMAIN`, and `BASE_DOMAIN`, so that all stack templates share the same domain convention.
18. As a portfolio maintainer, I want the four stack templates kept standalone and self-contained, so that external project repositories can copy a single template without external build generators.
19. As a portfolio maintainer, I want Docker healthchecks configured on both the reverse proxy and portal containers, so that startup ordering and container health are observable in `docker compose ps`.
20. As an operator running database provisioning, I want `.env` parsed strictly as `KEY=VALUE` data rather than executed with Bash `source`, so that unquoted `&` or `$` characters in taglines or passwords never break script execution.
21. As an operator provisioning PostgreSQL credentials, I want passwords in the printed `DATABASE_URL` to be percent-encoded, so that special characters such as `@`, `:`, `/`, or `#` produce valid connection strings.
22. As an operator provisioning MariaDB databases, I want the root password passed via environment variable inside the container execution rather than CLI flags, so that credentials are not exposed in process arguments or CLI warnings.
23. As an operator running the setup script, I want preflight validation of `.env`, tunnel token presence when the tunnel profile is active, metadata JSON validity, and Compose configuration before containers build, so that misconfigurations fail fast with clear diagnostics.
24. As an operator preparing production deployment, I want a warning if database passwords still match example placeholders when `BASE_DOMAIN` is not `localhost`, so that weak default credentials are caught before going live.
25. As a portfolio maintainer, I want pure shell helper logic testable locally without a running Docker daemon, so that script regressions are caught quickly on any workstation.

## Implementation Decisions

- **Catalog Module & Adapters:** Extract `ProjectCatalog` with a single `getSnapshot()` interface accepting injected router and metadata adapters, configuration values, and a clock function. Unify online and offline `PortfolioProject` mapping internally. Treat absent metadata files as empty, while invalid JSON or unexpected read failures log a warning and return `metadataOk: false` plus `metadataError` in the snapshot without failing the request. Enforce `ProjectSlug` as a single-label subdomain by rejecting dotted keys.
- **HTTP Handler & Entrypoint Split:** Separate portal HTTP request handling from TCP `listen()` bootstrapping. Route health requests to `200` regardless of `Host`, serve hub pages and catalog data only when `Host` matches `BASE_DOMAIN`, serve shared fallback CSS at a dedicated internal namespace path (`/ __kompilasi/styles.css` without spaces), and dispatch all other hosts to the HTML `404` `FallbackPage` rendered server-side with `PUBLIC_SCHEME`, `BASE_DOMAIN`, HTML-escaped values, and optional offline `PortfolioProject` enrichment (`title` and sanitized HTTP/HTTPS `repo` link when not hidden).
- **Fallback Removal & Routing Consolidation:** Delete the standalone fallback container definition and its container assets. Add a low-priority catch-all router label on the portal service in Compose so unmatched hosts flow to the portal.
- **Reverse-Proxy Discovery Seam:** Extract a dedicated Traefik router adapter responsible for querying active routers, parsing `Host(...)` rules (including multiple host arguments), and returning normalized `{ routerName, slug, host }` records. Remove hardcoded infrastructure router names (`INFRA_ROUTERS`); exclude internal providers, rules without hosts, root/www hosts, and optional `IGNORED_SUBDOMAINS`.
- **Templates & Container Health:** Keep the four stack templates self-contained for standalone copying; update the PHP/Laravel template's `APP_URL` default to compose `PUBLIC_SCHEME`, `SUBDOMAIN`, and `BASE_DOMAIN`. Enable Traefik ping configuration and add Compose healthchecks to both the reverse proxy and portal containers.
- **Safe Shell Helpers & Preflight Checks:** Extract shared shell functions for inert key-value `.env` parsing (preserving special characters like `&` without shell evaluation and trimming outer quotes), URI percent-encoding for database connection strings, and preflight checks (`CLOUDFLARE_TUNNEL_TOKEN` required when `tunnel` profile is active, metadata JSON syntax validation when a runtime parser is available, Compose config verification, and production default-password warnings). Update MariaDB container execution to pass the root password via `MARIADB_PWD` instead of CLI arguments. Keep Redis out of per-project database provisioning.
- **Runtime Constraints:** Keep zero third-party npm dependencies in the portal; rely exclusively on Node 22 built-in modules and `node --test`.

## Testing Decisions

- **What Makes a Good Test:** Tests exercise modules strictly through their public external interfaces (`ProjectCatalog.getSnapshot()`, the HTTP handler's request/response interface, the Traefik router adapter interface, and shell helper entrypoints) using in-memory adapters or temporary fixture files, asserting on observable outputs (HTTP status codes, headers, HTML/JSON payloads, snapshot fields, stdout/exit codes) rather than internal helper functions or private state.
- **Modules Under Test:**
  - Portal HTTP handler & `Host` dispatch (including `/health`, `/api/projects`, static asset traversal protection, `/__kompilasi/styles.css`, and enriched vs generic `404` `FallbackPage`).
  - `ProjectCatalog` (`ProjectSlug` single-label enforcement, `hidden`, `showWhenOffline`, sorting order, graceful malformed metadata reporting, missing metadata handling).
  - Traefik router adapter (rule DSL parsing, structural exclusion of internal/catch-all/root/`www` routes, `IGNORED_SUBDOMAINS`, HTTP failure fallback).
  - Shared shell helper module (`parse_env` with unquoted `&`, spaces, comments, and quotes; password URI percent-encoding; preflight validation checks against temporary `.env` and JSON fixtures without Docker).
- **Prior Art:** There are no pre-existing automated tests in this repository; this work establishes the initial test suite using Node 22's built-in `node:test` and `node:assert/strict` (and local shell assertions for provisioning helpers), plus `docker compose config --quiet` static validation where Docker CLI is available.

## Out of Scope

- Splitting client-side filtering/rendering logic in the browser frontend into separate modules or adding frontend unit tests.
- Building a YAML generator or shared template compiler for the stack templates.
- Adding per-project Redis ACL user provisioning to the database creation script.
- Migrating existing environment files automatically or changing Cloudflare Tunnel manual dashboard setup steps beyond documentation alignment if needed.

## Further Notes

- Aligns with `GLOSSARY.md` (`ProjectSlug`, `PortfolioProject`, `ProjectCatalog`, `FallbackPage`) and ADRs `0001` through `0004`.
- Follow-up work after ticket breakdown can use `/to-tickets` and `/implement` (or `/implement-spec`).

