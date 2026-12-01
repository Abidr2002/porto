"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");

const {
  createProjectCatalog,
  createFileMetadataLoader,
} = require("../lib/catalog");

const BASE_CONFIG = {
  BASE_DOMAIN: "Portfolio.Example.COM",
  PUBLIC_SCHEME: "https",
  PORTFOLIO_OWNER: "Abid",
  PORTFOLIO_TAGLINE: "Selected systems",
};

describe("ProjectCatalog.getSnapshot", () => {
  it("maps an active router into an online PortfolioProject with config defaults and clock timestamp", async () => {
    const catalog = createProjectCatalog({
      loadRouters: async () => ({
        ok: true,
        routes: [
          {
            routerName: "ims@docker",
            slug: "ims",
            host: "ims.portfolio.example.com",
          },
        ],
      }),
      loadMetadata: async () => ({}),
      config: BASE_CONFIG,
      now: () => new Date("2026-01-02T03:04:05.000Z"),
    });

    const snapshot = await catalog.getSnapshot();

    assert.equal(snapshot.owner, "Abid");
    assert.equal(snapshot.tagline, "Selected systems");
    assert.equal(snapshot.baseDomain, "portfolio.example.com");
    assert.equal(snapshot.publicScheme, "https");
    assert.equal(snapshot.traefikConnected, true);
    assert.equal(snapshot.metadataOk, true);
    assert.equal(snapshot.metadataError, null);
    assert.equal(snapshot.updatedAt, "2026-01-02T03:04:05.000Z");
    assert.deepEqual(snapshot.projects, [
      {
        slug: "ims",
        host: "ims.portfolio.example.com",
        url: "https://ims.portfolio.example.com",
        title: "Ims",
        description:
          "Project aktif yang terdeteksi otomatis oleh reverse proxy.",
        category: "Web App",
        tags: [],
        repo: null,
        featured: false,
        status: "online",
        router: "ims@docker",
      },
    ]);
  });

  it("reconciles online and offline projects, omits hidden entries, enforces single-label ProjectSlug, and sorts consistently", async () => {
    const catalog = createProjectCatalog({
      loadRouters: async () => ({
        ok: true,
        routes: [
          {
            routerName: "beta@docker",
            slug: "beta",
            host: "beta.portfolio.example.com",
          },
          {
            routerName: "alpha@docker",
            slug: "alpha",
            host: "alpha.portfolio.example.com",
          },
          {
            routerName: "alpha-dup@docker",
            slug: "alpha",
            host: "alpha.portfolio.example.com",
          },
          {
            routerName: "secret@docker",
            slug: "secret",
            host: "secret.portfolio.example.com",
          },
          {
            routerName: "nested@docker",
            slug: "api.v2",
            host: "api.v2.portfolio.example.com",
          },
        ],
      }),
      loadMetadata: async () => ({
        alpha: {
          title: "Alpha App",
          description: "Live alpha",
          category: "API",
          tags: ["Node"],
          repo: "https://github.com/example/alpha",
          featured: false,
          showWhenOffline: true,
        },
        beta: {
          title: "Beta Featured",
          featured: true,
        },
        secret: {
          title: "Secret Online",
          hidden: true,
          showWhenOffline: true,
        },
        "gamma-offline": {
          title: "Gamma Offline",
          featured: true,
          showWhenOffline: true,
        },
        "delta-offline": {
          title: "Delta Offline",
          showWhenOffline: true,
        },
        "not-shown": {
          title: "Not Shown When Offline",
          showWhenOffline: false,
        },
        "hidden-offline": {
          title: "Hidden Offline",
          hidden: true,
          showWhenOffline: true,
        },
        "dotted.slug": {
          title: "Dotted Slug Should Be Ignored",
          showWhenOffline: true,
        },
        "api.v2.portfolio.example.com": {
          title: "Full Host Key Should Be Ignored",
          showWhenOffline: true,
        },
      }),
      config: BASE_CONFIG,
      now: () => new Date("2026-01-02T03:04:05.000Z"),
    });

    const snapshot = await catalog.getSnapshot();

    assert.deepEqual(
      snapshot.projects.map((p) => ({
        slug: p.slug,
        status: p.status,
        featured: p.featured,
        title: p.title,
        host: p.host,
        url: p.url,
        router: p.router,
        description: p.description,
      })),
      [
        {
          slug: "beta",
          status: "online",
          featured: true,
          title: "Beta Featured",
          host: "beta.portfolio.example.com",
          url: "https://beta.portfolio.example.com",
          router: "beta@docker",
          description:
            "Project aktif yang terdeteksi otomatis oleh reverse proxy.",
        },
        {
          slug: "alpha",
          status: "online",
          featured: false,
          title: "Alpha App",
          host: "alpha.portfolio.example.com",
          url: "https://alpha.portfolio.example.com",
          router: "alpha@docker",
          description: "Live alpha",
        },
        {
          slug: "gamma-offline",
          status: "offline",
          featured: true,
          title: "Gamma Offline",
          host: "gamma-offline.portfolio.example.com",
          url: "https://gamma-offline.portfolio.example.com",
          router: null,
          description: "Project sedang dalam mode tidur/offline.",
        },
        {
          slug: "delta-offline",
          status: "offline",
          featured: false,
          title: "Delta Offline",
          host: "delta-offline.portfolio.example.com",
          url: "https://delta-offline.portfolio.example.com",
          router: null,
          description: "Project sedang dalam mode tidur/offline.",
        },
      ]
    );
  });

  it("treats missing metadata files as empty without warning", async (t) => {
    const warnMock = t.mock.method(console, "warn", () => {});
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "kompilasi-meta-"));
    t.after(async () => {
      await fs.rm(tempDir, { recursive: true, force: true });
    });

    const catalog = createProjectCatalog({
      loadRouters: async () => ({
        ok: true,
        routes: [
          {
            routerName: "ims@docker",
            slug: "ims",
            host: "ims.portfolio.example.com",
          },
        ],
      }),
      loadMetadata: createFileMetadataLoader(
        path.join(tempDir, "missing-projects.json")
      ),
      config: BASE_CONFIG,
      now: () => new Date("2026-01-02T03:04:05.000Z"),
    });

    const snapshot = await catalog.getSnapshot();

    assert.equal(snapshot.metadataOk, true);
    assert.equal(snapshot.metadataError, null);
    assert.equal(snapshot.projects.length, 1);
    assert.equal(snapshot.projects[0].slug, "ims");
    assert.equal(warnMock.mock.callCount(), 0);
  });

  it("logs a warning and flags metadataOk=false on malformed JSON while preserving live router projects", async (t) => {
    const warnMock = t.mock.method(console, "warn", () => {});
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "kompilasi-meta-"));
    t.after(async () => {
      await fs.rm(tempDir, { recursive: true, force: true });
    });

    const brokenFile = path.join(tempDir, "projects.json");
    await fs.writeFile(brokenFile, "{ broken json", "utf8");

    const catalog = createProjectCatalog({
      loadRouters: async () => ({
        ok: true,
        routes: [
          {
            routerName: "ims@docker",
            slug: "ims",
            host: "ims.portfolio.example.com",
          },
        ],
      }),
      loadMetadata: createFileMetadataLoader(brokenFile),
      config: BASE_CONFIG,
      now: () => new Date("2026-01-02T03:04:05.000Z"),
    });

    const snapshot = await catalog.getSnapshot();

    assert.equal(snapshot.metadataOk, false);
    assert.equal(typeof snapshot.metadataError, "string");
    assert.ok(snapshot.metadataError.length > 0);
    assert.equal(snapshot.traefikConnected, true);
    assert.equal(snapshot.projects.length, 1);
    assert.equal(snapshot.projects[0].slug, "ims");
    assert.equal(warnMock.mock.callCount(), 1);
  });

  it("handles injected ENOENT and unexpected read errors consistently", async (t) => {
    const warnMock = t.mock.method(console, "warn", () => {});

    const enoentCatalog = createProjectCatalog({
      loadRouters: async () => ({ ok: true, routes: [] }),
      loadMetadata: async () => {
        const err = new Error("ENOENT: no such file");
        err.code = "ENOENT";
        throw err;
      },
      config: BASE_CONFIG,
    });

    const enoentSnapshot = await enoentCatalog.getSnapshot();
    assert.equal(enoentSnapshot.metadataOk, true);
    assert.equal(enoentSnapshot.metadataError, null);
    assert.equal(warnMock.mock.callCount(), 0);

    const eaccesCatalog = createProjectCatalog({
      loadRouters: async () => ({
        ok: true,
        routes: [
          {
            routerName: "ims@docker",
            slug: "ims",
            host: "ims.portfolio.example.com",
          },
        ],
      }),
      loadMetadata: async () => {
        const err = new Error("EACCES: permission denied");
        err.code = "EACCES";
        throw err;
      },
      config: BASE_CONFIG,
    });

    const eaccesSnapshot = await eaccesCatalog.getSnapshot();
    assert.equal(eaccesSnapshot.metadataOk, false);
    assert.match(eaccesSnapshot.metadataError, /permission denied/i);
    assert.equal(eaccesSnapshot.projects.length, 1);
    assert.equal(warnMock.mock.callCount(), 1);
  });

  it("flags invalid metadata JSON structure and preserves offline projects when Traefik is disconnected", async (t) => {
    const warnMock = t.mock.method(console, "warn", () => {});
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "kompilasi-meta-"));
    t.after(async () => {
      await fs.rm(tempDir, { recursive: true, force: true });
    });

    const badShapeFile = path.join(tempDir, "projects.json");
    await fs.writeFile(badShapeFile, JSON.stringify({ projects: [] }), "utf8");

    const badShapeCatalog = createProjectCatalog({
      loadRouters: async () => ({ ok: false, routes: [] }),
      loadMetadata: createFileMetadataLoader(badShapeFile),
      config: BASE_CONFIG,
    });

    const badShapeSnapshot = await badShapeCatalog.getSnapshot();
    assert.equal(badShapeSnapshot.traefikConnected, false);
    assert.equal(badShapeSnapshot.metadataOk, false);
    assert.match(badShapeSnapshot.metadataError, /projects/i);
    assert.equal(warnMock.mock.callCount(), 1);

    const offlineCatalog = createProjectCatalog({
      loadRouters: async () => ({ ok: false, routes: [] }),
      loadMetadata: async () => ({
        "offline-only": {
          title: "Offline Only",
          showWhenOffline: true,
        },
      }),
      config: BASE_CONFIG,
    });

    const offlineSnapshot = await offlineCatalog.getSnapshot();
    assert.equal(offlineSnapshot.traefikConnected, false);
    assert.equal(offlineSnapshot.metadataOk, true);
    assert.equal(offlineSnapshot.projects.length, 1);
    assert.equal(offlineSnapshot.projects[0].slug, "offline-only");
    assert.equal(offlineSnapshot.projects[0].status, "offline");
  });

  it("normalizes untrimmed/uppercase PUBLIC_SCHEME and BASE_DOMAIN and defaults invalid schemes to http", async () => {
    const httpsCatalog = createProjectCatalog({
      loadRouters: async () => ({
        ok: true,
        routes: [
          {
            routerName: "ims@docker",
            slug: "ims",
          },
        ],
      }),
      loadMetadata: async () => ({
        dormant: {
          title: "Dormant",
          showWhenOffline: true,
        },
      }),
      config: {
        BASE_DOMAIN: "  Portfolio.Example.COM  ",
        PUBLIC_SCHEME: "  HTTPS  ",
      },
      now: () => new Date("2026-01-02T03:04:05.000Z"),
    });

    const httpsSnapshot = await httpsCatalog.getSnapshot();
    assert.equal(httpsSnapshot.baseDomain, "portfolio.example.com");
    assert.equal(httpsSnapshot.publicScheme, "https");
    assert.deepEqual(
      httpsSnapshot.projects.map((p) => ({
        slug: p.slug,
        host: p.host,
        url: p.url,
      })),
      [
        {
          slug: "ims",
          host: "ims.portfolio.example.com",
          url: "https://ims.portfolio.example.com",
        },
        {
          slug: "dormant",
          host: "dormant.portfolio.example.com",
          url: "https://dormant.portfolio.example.com",
        },
      ]
    );

    const invalidSchemeCatalog = createProjectCatalog({
      loadRouters: async () => ({ ok: true, routes: [] }),
      loadMetadata: async () => ({
        dormant: {
          title: "Dormant",
          showWhenOffline: true,
        },
      }),
      config: {
        BASE_DOMAIN: "   ",
        PUBLIC_SCHEME: "  ftp  ",
      },
    });

    const invalidSnapshot = await invalidSchemeCatalog.getSnapshot();
    assert.equal(invalidSnapshot.baseDomain, "localhost");
    assert.equal(invalidSnapshot.publicScheme, "http");
    assert.equal(invalidSnapshot.projects[0].url, "http://dormant.localhost");
  });

  it("includes standalone mobile/external projects with bilingual locales and ranks online -> standalone -> offline", async () => {
    const catalog = createProjectCatalog({
      loadRouters: async () => ({
        ok: true,
        routes: [
          {
            routerName: "ims@docker",
            slug: "ims",
            host: "ims.portfolio.example.com",
          },
        ],
      }),
      loadMetadata: async () => ({
        ims: {
          title: "Warehouse IMS",
          featured: true,
          kind: "hosted",
        },
        "financial-tracker": {
          title: "Financial Tracker",
          category: "Mobile",
          kind: "mobile",
          featured: true,
          locales: {
            id: { summary: "Ringkasan ID" },
            en: { summary: "Summary EN" },
          },
        },
        dormant: {
          title: "Dormant App",
          showWhenOffline: true,
        },
      }),
      config: BASE_CONFIG,
    });

    const snapshot = await catalog.getSnapshot();
    assert.deepEqual(
      snapshot.projects.map((p) => ({
        slug: p.slug,
        status: p.status,
        host: p.host,
        url: p.url,
        kind: p.kind,
      })),
      [
        {
          slug: "ims",
          status: "online",
          host: "ims.portfolio.example.com",
          url: "https://ims.portfolio.example.com",
          kind: "hosted",
        },
        {
          slug: "financial-tracker",
          status: "standalone",
          host: null,
          url: null,
          kind: "mobile",
        },
        {
          slug: "dormant",
          status: "offline",
          host: "dormant.portfolio.example.com",
          url: "https://dormant.portfolio.example.com",
          kind: undefined,
        },
      ]
    );
    assert.equal(
      snapshot.projects[1].locales.en.summary,
      "Summary EN"
    );
  });

  it("sanitizes standalone liveUrl and filters unsafe screenshots in ProjectCatalog", async () => {
    const catalog = createProjectCatalog({
      loadRouters: async () => ({ ok: true, routes: [] }),
      loadMetadata: async () => ({
        "valid-ext": {
          title: "External Showcase",
          kind: "external",
          liveUrl: "https://demo.example.com/app",
          screenshots: [
            { src: "https://cdn.example.com/screen.png", alt: "Valid" },
            { src: "/assets/local.png", alt: "Local" },
            { src: "//evil.example.com/x.png", alt: "Protocol-relative" },
            { src: "/\\evil.example.com/x.png", alt: "Backslash-relative" },
            { src: "javascript:alert(1)", alt: "XSS" },
            { alt: "Missing src" },
          ],
        },
        "unsafe-ext": {
          title: "Unsafe External",
          kind: "mobile",
          liveUrl: "javascript:alert(1)",
          screenshots: [{ src: "data:text/html,<script>alert(1)</script>" }],
        },
      }),
      config: BASE_CONFIG,
    });

    const snapshot = await catalog.getSnapshot();
    const valid = snapshot.projects.find((p) => p.slug === "valid-ext");
    const unsafe = snapshot.projects.find((p) => p.slug === "unsafe-ext");

    assert.equal(valid.url, "https://demo.example.com/app");
    assert.deepEqual(valid.screenshots, [
      { src: "https://cdn.example.com/screen.png", alt: "Valid" },
      { src: "/assets/local.png", alt: "Local" },
    ]);

    assert.equal(unsafe.url, null);
    assert.equal(unsafe.screenshots, undefined);
  });
});
