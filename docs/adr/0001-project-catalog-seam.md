# 0001. Deepen ProjectCatalog behind router and metadata seams

Status: accepted

`portal/server.js` previously coupled environment config, Traefik HTTP fetching, `projects.json` file reading, duplicated online/offline project mapping, and `server.listen()` in one file with no exported interfaces or tests.

We isolate catalog assembly into a `ProjectCatalog` module (`getSnapshot()`) with injected `RouterAdapter` and `MetadataAdapter` ports (HTTP/FS in production, in-memory in `node --test`), keep HTTP handler creation separate from `server.listen()`, and enforce `ProjectSlug` as a single-label subdomain across both online and offline entries.

## Consequences

- `projects.json` read/parse failures degrade gracefully: live Traefik routes still render while `metadataOk: false`, `metadataError`, and a `console.warn` surface the fault instead of returning HTTP 500.
- `portal` keeps zero external npm dependencies by using Node 22's built-in `node --test` runner.
- Dotted keys in `projects.json` are disallowed in favor of single-label `ProjectSlug` identifiers matching Cloudflare's first-level wildcard SSL constraint.
