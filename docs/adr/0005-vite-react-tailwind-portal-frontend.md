# 0005. Separate Vite/React/Tailwind build-time frontend from zero-dependency Node runtime

Status: accepted

`portal` previously served static vanilla HTML/CSS/JS directly from `portal/public/` with no build step, while ADR-0001 kept `portal` at zero external npm dependencies. Redesigning the portal into a bilingual, multi-view personal introduction and project-detail showcase using Vite, React, and Tailwind CSS introduces frontend build dependencies.

We place the Vite + React + Tailwind application in `portal/client/` as a build-time frontend toolchain that compiles static assets into `portal/dist/` via a multi-stage `portal/Dockerfile`, while keeping the Node.js HTTP runtime (`portal/server.js` and `portal/lib/*`) strictly zero-runtime-dependencies and tested with `node --test`. The Node server handles SPA history fallback for matched `BASE_DOMAIN` routes (such as `/projects/:slug`) and continues serving shared design-system CSS at `/__kompilasi/styles.css` for the server-rendered 404 `FallbackPage`.

## Considered Options

- **Bundled server + frontend dependencies in root `portal/package.json` with Express/framework SSR**: Rejected because it breaks ADR-0001's zero-dependency server runtime and forces test/container runtime bloat.
- **Keep vanilla HTML/CSS/JS**: Rejected because the owner selected Vite + React + Tailwind CSS for component modularity across the bilingual landing page and project detail views.

## Consequences

- `portal/Dockerfile` runs a Node builder stage (`npm ci && npm run build` inside `portal/client/`) and copies `portal/dist/` into the lean `node:22-alpine` runtime image without shipping `node_modules` to production.
- `portal/lib/http.js` must serve `portal/dist/` (falling back cleanly to `portal/public/` in unit tests when `dist/` is absent) and route non-file GET paths on `BASE_DOMAIN` to `index.html` while keeping `/api/*`, `/health`, `/__kompilasi/*`, and unmatched-host `FallbackPage` dispatch isolated.
- Any `FallbackPage` style tokens must stay synchronized with the compiled Tailwind/design-system stylesheet served at `/__kompilasi/styles.css`.
