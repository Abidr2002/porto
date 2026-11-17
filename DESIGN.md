---
name: Kompilasi Portal - Field Engineering Dossier
description: Bilingual Light and Dark personal engineering portfolio and self-hosted project hub built around a Field Engineering Dossier visual system.
colors:
  safety-vermilion: "#b93b19"
  safety-vermilion-hover: "#9f3012"
  safety-vermilion-dark: "#f0643c"
  drafting-stone: "#efece6"
  dossier-paper: "#f9f8f5"
  carbon-ink: "#16181a"
  graphite-muted: "#4b5259"
  hairline-stone: "#7e786e"
  anodized-slate: "#131619"
  brushed-slate: "#1b1f24"
  bone-ink: "#eeece6"
  steel-muted: "#a8b0b8"
  hairline-slate: "#666f7b"
typography:
  display:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "clamp(2.25rem, 5vw, 3.75rem)"
    fontWeight: 800
    lineHeight: 1.04
    letterSpacing: "-0.03em"
  headline:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 700
    lineHeight: 1.25
  body:
    fontFamily: "Public Sans, system-ui, -apple-system, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "Chivo Mono, ui-monospace, SFMono-Regular, Menlo, monospace"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1.4
rounded:
  xs: "4px"
  sm: "6px"
  md: "8px"
  lg: "12px"
  full: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
  2xl: "64px"
components:
  button-primary:
    backgroundColor: "{colors.safety-vermilion}"
    textColor: "#ffffff"
    rounded: "{rounded.md}"
    padding: "10px 24px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.safety-vermilion-hover}"
  button-secondary:
    backgroundColor: "{colors.dossier-paper}"
    textColor: "{colors.carbon-ink}"
    rounded: "{rounded.md}"
    padding: "10px 20px"
    height: "44px"
  dossier-card:
    backgroundColor: "{colors.dossier-paper}"
    textColor: "{colors.carbon-ink}"
    rounded: "{rounded.lg}"
    padding: "24px"
  status-online:
    backgroundColor: "{colors.safety-vermilion}"
    textColor: "#ffffff"
    rounded: "{rounded.full}"
    padding: "2px 10px"
---

# Design System: Kompilasi Portal

## Overview

**Creative North Star: "Field Engineering Dossier"**

Kompilasi Portal presents Ahmad Hauzan Abid Romadhon's engineering profile and self-hosted software systems as a verifiable field engineering dossier. Rather than decorative dark-mode neon gradients or generic SaaS templates, every surface pairs matte paper-and-slate grounds with crisp 1px structural boundaries, tabular technical metadata, and direct pathways into dedicated project case studies (`/projects/:slug`).

**Key Characteristics:**
- Dual-mode Light (`drafting-stone` ground) and Dark (`anodized-slate` ground) parity verified against WCAG 2.2 AA contrast ratios.
- One deliberate safety-vermilion accent reserved strictly for primary actions, live `Online` status markers, and active role callouts.
- Self-hosted display, body, and monospace typography with zero external font CDNs.
- Content-driven asymmetric rhythm from the 55/45 first viewport down through the filterable Project Catalog, Experience Ledger, and Direct Contact close.

## Colors

The palette uses two neutral ground-and-ink registers (Light and Dark) anchored by one deliberate vermilion accent.

### Primary
- **Safety Vermilion** (`#b93b19` in Light mode, `#f0643c` in Dark mode): Used strictly for primary conversion buttons (`Lihat Karya` / `Explore Systems`, `Kirim Email` / `Send Email`, `Buka Aplikasi` / `Open Live App`), active `Online` status pills, focus outlines, and project role callouts.

### Neutral
- **Drafting Stone** (`#efece6`): Primary Light mode page canvas.
- **Dossier Paper** (`#f9f8f5`): Primary Light mode card and elevated surface ground.
- **Carbon Ink** (`#16181a`): Primary Light mode headings and high-contrast body ink.
- **Graphite Muted** (`#4b5259`): Secondary Light mode prose and metadata ink (7.46:1 on Dossier Paper).
- **Hairline Stone** (`#7e786e`): Light mode 1px structural borders meeting 3:1 non-text contrast against Drafting Stone.
- **Anodized Slate** (`#131619`): Primary Dark mode page canvas.
- **Brushed Slate** (`#1b1f24`): Primary Dark mode card and elevated surface ground.
- **Bone Ink** (`#eeece6`): Primary Dark mode headings and body ink.
- **Steel Muted** (`#a8b0b8`): Secondary Dark mode prose and metadata ink (7.54:1 on Brushed Slate).
- **Hairline Slate** (`#666f7b`): Dark mode 1px structural borders meeting 3:1 non-text contrast against Brushed Slate.

### Named Rules
**The Single-Accent Discipline Rule.** Safety Vermilion occupies less than 10% of any screen. Supporting badges (`Offline`, `Mobile`, `Web App`), tech tags, and secondary controls stay strictly neutral.

## Typography

**Display Font:** Archivo (weights 600, 700, 800) with `system-ui, sans-serif` fallback.
**Body Font:** Public Sans (weights 400, 500, 600, 700) with `system-ui, sans-serif` fallback.
**Label/Mono Font:** Chivo Mono (weights 400, 500) with `ui-monospace, SFMono-Regular, Menlo, monospace` fallback.

**Character:** Archivo gives the engineer nameplate and project headers compact industrial clarity, Public Sans sustains bilingual Indonesian/English long-form reading up to 65ch, and Chivo Mono aligns tabular index numbers, subdomain hosts, dates, and tech tags without acting as a decorative costume.

### Hierarchy
- **Display** (800, `clamp(2.25rem, 5vw, 3.75rem)`, line-height `1.04`, tracking `-0.03em`): Landing hero nameplate (`h1`).
- **Headline** (700, `1.5rem` to `1.875rem`, line-height `1.15`, tracking `-0.02em`): Section titles and project detail titles.
- **Title** (700, `1.125rem` to `1.25rem`, line-height `1.25`): Project card titles and internship/credential headers.
- **Body** (400, `1rem`, line-height `1.6`, max-width `65ch`): Summary paragraphs, case study breakdowns, and bullet lists.
- **Label** (500, `0.75rem`, tabular numerals): Project index numbers (`01`-`04`), hostnames, dates, and status pills.

## Layout

Content sits within a `max-w-6xl` (`1152px`) container on the landing page and `max-w-5xl` (`1024px`) on `/projects/:slug`, with responsive horizontal gutters (`16px` mobile, `24px` tablet, `32px` desktop). The first viewport uses a 12-column asymmetric split (`lg:col-span-7` identity and primary actions beside `lg:col-span-5` clickable 01-04 System Dossier), followed by varied section compositions: filterable full-width featured project dossiers, a 2-column supporting grid when two or more non-featured items exist (collapsing to full width for a single item), a 5/7 split for Capabilities and Experience Ledger, and a single-strip Direct Contact close.

## Elevation & Depth

Surfaces are flat by default and establish hierarchy through tonal stepping (`#efece6` ground to `#f9f8f5` card surface in Light; `#131619` to `#1b1f24` in Dark) and crisp 1px borders (`#7e786e` / `#666f7b`), with zero soft floating drop shadows or neon glows. Hover states shift border contrast to full foreground ink (`--ink`) and raise the surface slightly (`#ffffff` / `#22272e`).

**The Flat-By-Default Rule.** Never combine 1px structural borders with large soft shadows or colored glows.

## Shapes

Cards use a restrained `12px` radius (`rounded-xl`), interactive buttons and search inputs use `8px` (`rounded-lg`), technical stack tags use `4px`-`6px` (`rounded` / `rounded-md`), and only live `Online` status indicators use a full pill (`9999px`) with a static 6px dot.

## Components

### Buttons
- **Shape:** `8px` radius (`rounded-lg`), minimum `44px` height for touch accessibility.
- **Primary:** Safety Vermilion fill with full-contrast inverted ink, darkening on hover (`--accent-hover`).
- **Secondary / Outline:** Transparent or surface ground with 1px `--border` stroke, snapping to `--ink` border on hover.

### Dossier Cards
- **Corner Style:** `12px` radius (`rounded-xl`), `1px` `--border`, `20px`-`24px` internal padding.
- **Hierarchy:** Featured projects span full catalog width with role callout, full summary, tags, and stacked action buttons (`Lihat Detail` + `Buka Aplikasi`); supporting projects use compact cards; hero dossier items remain ultra-scannable index rows.

### Inputs / Fields
- **Style:** `44px` height, `8px` radius, `1px` `--border`, paired with an explicit visible `<label>`.
- **Focus:** `2px solid` `--accent` outline with `2px` offset (`:focus-visible`).

### Navigation
- **Desktop:** Single-row top utility bar with owner location mark, section anchors, clickable email, segmented `ID | EN` switcher, and Light/Dark toggle.
- **Mobile:** Compact top bar with `ID`/`EN` quick toggle and explicitly labeled `Menu` button (`44px` target) opening a keyboard-accessible drawer closable via `Escape`.

## Do's and Don'ts

### Do:
- **Do** verify every foreground/background pairing against WCAG 2.2 AA (`4.5:1` normal text, `3:1` large text and borders) in both Light and Dark modes.
- **Do** preserve full interactive states (loading, error with retry, empty with filter reset) and real `44px` tap targets.
- **Do** keep `FallbackPage` (`/public/styles.css`) synchronized with the core palette tokens.

### Don't:
- **Don't** add gradients, glassmorphism blur layers, glowing dots, decorative emojis, or em dashes (`—`).
- **Don't** fabricate statistics, testimonials, profile avatars, or external URLs not present in `profile.json` or `projects.json`.
- **Don't** expose internal reverse-proxy (Traefik) discovery status in the public UI.
