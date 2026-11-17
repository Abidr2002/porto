# 01: Deepen ProjectCatalog and separate portal HTTP handler

**What to build:** Extract `ProjectCatalog` behind injected router and metadata adapters so callers and tests exercise one `getSnapshot()` interface, unify online and offline `PortfolioProject` construction under a strict single-label `ProjectSlug` rule, surface malformed metadata faults without failing live discovery, separate HTTP request handling from TCP port binding, and establish an automated `node --test` suite with zero external npm dependencies.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] `ProjectCatalog` exposes a `getSnapshot()` interface accepting injected router-source and metadata-source adapters, configuration (`BASE_DOMAIN`, `PUBLIC_SCHEME`, `PORTFOLIO_OWNER`, `PORTFOLIO_TAGLINE`), and a clock function.
- [x] Online and offline `PortfolioProject` records are constructed through one unified internal path, and dotted keys in metadata are rejected or ignored in favor of single-label `ProjectSlug` identifiers.
- [x] Missing metadata files resolve cleanly as empty metadata, whereas malformed metadata JSON logs a warning and sets `metadataOk: false` plus `metadataError` in the snapshot while still returning active router projects.
- [x] Sorting preserves the existing contract: `online` before `offline`, `featured` first, then alphabetical by `title`; `hidden: true` entries are omitted in both online and offline paths.
- [x] Portal HTTP request handling is decoupled from `server.listen()` so importing the handler in tests never binds a TCP port.
- [x] Running the portal test command executes `node --test` with zero third-party packages and verifies `ProjectCatalog` behavior as well as `/health`, `/api/projects`, and static asset serving (including path traversal protection).

## Comments

- Resolved on `feat/kompilasi-architecture-hardening` (`b494726` merged at `fa2f4da`, refined after `/code-review` in `a3ccd8e`).
