# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary users are technical recruiters, hiring managers, and engineering peers evaluating **Ahmad Hauzan Abid Romadhon** (Abid Romadhon) for software engineering roles or technical collaboration. Visitors arrive at `https://abidromadhon.web.id/` on desktop or mobile to quickly verify who Abid is, examine his technical depth, inspect live running applications and engineering case studies, and reach out directly.

## Product Purpose

Transform the Kompilasi portal root (`abidromadhon.web.id`) from a Traefik router status screen into a cohesive personal introduction landing page and interactive engineering portfolio hub. Visitors understand Abid's engineering background in seconds, explore any defined project on a dedicated `/projects/:slug` detail page (problem, architecture, highlights, stack, live launch, repository), and launch live self-hosted applications directly.

## Positioning

Unlike static portfolio templates that only show mockups or bullet points, Kompilasi backs claims with live containerized applications running on Abid's own Proxmox VM + Docker + Cloudflare Tunnel infrastructure, alongside full technical case studies for both hosted web systems and offline-first mobile applications.

## Operating Context

- Self-hosted on Proxmox VM behind Cloudflare Tunnel and Traefik v3 reverse proxy (`*.abidromadhon.web.id`).
- Internal routing discovery (Traefik) remains active on the server to surface `Online` / `Offline` reachability on `/api/projects`, while Traefik/router internals are hidden from the public UI.
- Unmatched or offline project subdomains render the server-side 404 `FallbackPage` via `portal/lib/http.js` using shared styling at `/__kompilasi/styles.css`.
- Project catalog and owner profile data live in structured JSON (`portal/projects.json`, `portal/profile.json`) so projects and copy can be maintained without rebuilding the frontend.

## Capabilities and Constraints

- **Stack:** Vite + React + Tailwind CSS frontend (`portal/client/` built to `portal/dist/`), served by the existing zero-runtime-dependency Node 22 HTTP server (`portal/server.js`, `portal/lib/*`).
- **Bilingual (ID / EN):** Full Indonesian and English support via a client-side language toggle (`localStorage` persisted, clean URLs `/` and `/projects/:slug`).
- **Themes:** Working Light and Dark mode toggle, verified for contrast and layout parity across both modes.
- **Dedicated Project Detail Pages:** Every `PortfolioProject` navigates to `/projects/:slug` showing background/problem, architecture/solution, technical highlights, stack tags, role, year, live status/launch link (for online hosted apps or standalone projects with a `liveUrl`), and repository link (when available).
- **Backward Compatibility:** Preserve `GET /health`, `GET /api/projects`, `GET /__kompilasi/styles.css`, graceful `projects.json` fallback, and `FallbackPage` host dispatch.
- **Privacy & Git Safety:** Publicly show email (`abid.romadhon@gmail.com`) and omit phone number (`089610556303`). Keep the raw CV PDF (`docs/CV_*.pdf`) excluded via `.gitignore`.
- **Skill Alignment:** Update `docs/skills/deploy-to-kompilasi-hub/SKILL.md` to document the extended bilingual `projects.json` metadata schema.

## Brand Commitments

- **Owner Identity:** Ahmad Hauzan Abid Romadhon (Abid Romadhon), Junior Programmer & Fullstack Developer based in Surabaya, Indonesia.
- **Anti-Slop Discipline:** Strict compliance with `antislop` (During + After audit): no fabricated statistics, no invented testimonials, no fake GitHub/LinkedIn/repo URLs, no generic AI buzzwords, no em dashes (`—`), and no invented avatar/photo assets.
- **Honest Visual Assets:** Typography- and UI-led identity using real monogram/structured typography; no fabricated profile photos or AI illustrations.

## Evidence on Hand

Verified directly from `docs/CV_ATS_Ahmad_Hauzan_Abid_Romadhon-v2.pdf` and `portal/projects.json`:
- **Education:** Universitas Pembangunan Nasional "Veteran" Jawa Timur, S1 Informatika (2021 - 2026), GPA 3.91/4.00.
- **Certifications & Training:** BNSP Junior Web Programmer (Dec 2024 - Dec 2027); Dicoding Indonesia MSIB Front-End Web & Back-End (Jul 2023 - Dec 2023).
- **Internships:** Alfath Corp (Fullstack Web Developer Intern, Malang, Feb 2024 - Jul 2024); PT. Surabaya Mekabox (Data Entry & System Migration Intern, Gresik, Jan 2024 - Feb 2024).
- **Projects:**
  1. `inquiry-tagihan`: Cekflow - Distributed Bulk Inquiry System (Node.js, React.js, Redis, BullMQ, SSE, ALTCHA PoW, Docker, Proxmox VM, Cloudflare Tunnel).
  2. `ims`: Warehouse Inventory Management System (Node.js, Express, React.js, TypeScript, Prisma, PostgreSQL, Immutable Transaction Ledger, Pessimistic Locking, Transaction Reversal).
  3. `financial-tracker`: Financial Tracker - Offline-First Mobile Application (Flutter, Dart, SQLite/sqflite, BLoC Pattern, Clean Architecture, fl_chart, PDF/CSV export; non-hosted mobile showcase).
  4. `health-bmi-tracker`: Health & BMI Tracker Web Application (HTML, CSS, JS, React.js, Node.js, RESTful API; MSIB Dicoding capstone).
- **Public Profile Links:** Email (`abid.romadhon@gmail.com`) and GitHub (`https://github.com/Abidr2002/`).
- **Absences (must not fabricate):** No LinkedIn or per-project repository URLs are provided yet; no personal photo or project screenshots exist yet.

## Product Principles

1. **Identity First, Infrastructure Second:** Lead with Abid's engineering story and shipped work; keep proxy/container discovery invisible to visitors except as clean `Online`/`Offline` availability on live apps.
2. **Proof Over Buzzwords:** Describe concrete engineering mechanisms (Immutable Ledger, Pessimistic Locking, BullMQ + SSE, Clean Architecture Offline-First) instead of generic marketing adjectives.
3. **Every Project Earns a Deep Dive:** Clicking any project opens a complete, readable technical case study in both Indonesian and English.
4. **Honest Craft at Any Scale:** Keep Light/Dark modes, mobile breakpoints, keyboard navigation, and empty/loading/error states equally solid.

## Accessibility & Inclusion

- Meet WCAG 2.2 AA contrast (`4.5:1` normal text, `3:1` large text and non-text UI boundaries) in both Light and Dark modes.
- Full keyboard navigation (`Tab`, `Enter`, `Space`, `Escape`), visible focus indicators, `44px` minimum touch targets on mobile, and `prefers-reduced-motion: reduce` support.
