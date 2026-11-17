"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");

const { createPortalHandler, createPortalServer } = require("../server");

async function startTestServer(t, handler) {
  const server = http.createServer(handler);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(
    () =>
      new Promise((resolve) => {
        server.close(resolve);
      })
  );
  const address = server.address();
  return address.port;
}

function sendRawRequest(port, reqPath, method = "GET", headers = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        hostname: "127.0.0.1",
        port,
        path: reqPath,
        method,
        headers,
      },
      (res) => {
        const chunks = [];
        res.on("data", (chunk) => chunks.push(chunk));
        res.on("end", () => {
          resolve({
            status: res.statusCode,
            headers: res.headers,
            body: Buffer.concat(chunks).toString("utf8"),
          });
        });
      }
    );
    req.on("error", reject);
    req.end();
  });
}

describe("Portal HTTP handler", () => {
  it("responds 200 JSON on /health and /api/projects without binding a port on import", async (t) => {
    const sampleSnapshot = {
      owner: "Test Owner",
      tagline: "Test Tagline",
      baseDomain: "example.com",
      publicScheme: "https",
      traefikConnected: true,
      metadataOk: true,
      metadataError: null,
      updatedAt: "2026-01-02T03:04:05.000Z",
      projects: [
        {
          slug: "ims",
          host: "ims.example.com",
          url: "https://ims.example.com",
          title: "IMS",
          description: "Inventory",
          category: "Web App",
          tags: [],
          repo: null,
          featured: true,
          status: "online",
          router: "ims@docker",
        },
      ],
    };

    const tempPublicDir = await fs.mkdtemp(
      path.join(os.tmpdir(), "kompilasi-public-")
    );
    t.after(async () => {
      await fs.rm(tempPublicDir, { recursive: true, force: true });
    });

    const handler = createPortalHandler({
      catalog: {
        getSnapshot: async () => sampleSnapshot,
      },
      publicDir: tempPublicDir,
      baseDomain: "example.com",
      publicScheme: "https",
    });

    const port = await startTestServer(t, handler);

    const healthRes = await sendRawRequest(port, "/health");
    assert.equal(healthRes.status, 200);
    assert.match(healthRes.headers["content-type"], /application\/json/);
    assert.equal(healthRes.headers["cache-control"], "no-store");
    assert.deepEqual(JSON.parse(healthRes.body), { ok: true });

    const projectsRes = await sendRawRequest(port, "/api/projects", "GET", {
      Host: "example.com",
    });
    assert.equal(projectsRes.status, 200);
    assert.match(projectsRes.headers["content-type"], /application\/json/);
    assert.equal(projectsRes.headers["cache-control"], "no-store");
    assert.deepEqual(JSON.parse(projectsRes.body), sampleSnapshot);
  });

  it("serves static files with MIME types, returns 404 for missing files, and blocks path traversal with 403", async (t) => {
    const rootDir = await fs.mkdtemp(path.join(os.tmpdir(), "kompilasi-static-"));
    const publicDir = path.join(rootDir, "public");
    await fs.mkdir(publicDir, { recursive: true });
    await fs.writeFile(
      path.join(publicDir, "index.html"),
      "<h1>Portal</h1>",
      "utf8"
    );
    await fs.writeFile(
      path.join(publicDir, "styles.css"),
      "body { color: #fff; }",
      "utf8"
    );
    await fs.writeFile(
      path.join(rootDir, "secret.txt"),
      "do-not-leak",
      "utf8"
    );
    t.after(async () => {
      await fs.rm(rootDir, { recursive: true, force: true });
    });

    const handler = createPortalHandler({
      catalog: {
        getSnapshot: async () => ({ projects: [] }),
      },
      publicDir,
      baseDomain: "localhost",
      publicScheme: "http",
    });

    const port = await startTestServer(t, handler);

    const indexRes = await sendRawRequest(port, "/", "GET", {
      Host: "localhost",
    });
    assert.equal(indexRes.status, 200);
    assert.match(indexRes.headers["content-type"], /text\/html/);
    assert.equal(indexRes.body, "<h1>Portal</h1>");

    const cssRes = await sendRawRequest(port, "/styles.css", "GET", {
      Host: "localhost:3000",
    });
    assert.equal(cssRes.status, 200);
    assert.match(cssRes.headers["content-type"], /text\/css/);
    assert.equal(cssRes.body, "body { color: #fff; }");

    const missingRes = await sendRawRequest(port, "/does-not-exist.js", "GET", {
      Host: "localhost",
    });
    assert.equal(missingRes.status, 404);

    const traversalRes = await sendRawRequest(port, "/../secret.txt", "GET", {
      Host: "localhost",
    });
    assert.equal(traversalRes.status, 403);

    const encodedTraversalRes = await sendRawRequest(
      port,
      "/%2e%2e/secret.txt",
      "GET",
      { Host: "localhost" }
    );
    assert.equal(encodedTraversalRes.status, 403);

    const parentTraversalRes = await sendRawRequest(port, "/..", "GET", {
      Host: "localhost",
    });
    assert.equal(parentTraversalRes.status, 403);

    const malformedEncodingRes = await sendRawRequest(port, "/%ZZ", "GET", {
      Host: "localhost",
    });
    assert.equal(malformedEncodingRes.status, 400);
  });

  it("dispatches by Host/X-Forwarded-Host, keeps /health host-independent, and serves 404 FallbackPage on unmatched hosts", async (t) => {
    const tempPublicDir = await fs.mkdtemp(
      path.join(os.tmpdir(), "kompilasi-dispatch-")
    );
    await fs.writeFile(
      path.join(tempPublicDir, "index.html"),
      "<h1>Hub</h1>",
      "utf8"
    );
    t.after(async () => {
      await fs.rm(tempPublicDir, { recursive: true, force: true });
    });

    const handler = createPortalHandler({
      catalog: {
        getSnapshot: async () => ({ projects: [] }),
      },
      publicDir: tempPublicDir,
      baseDomain: "Portfolio.Example.COM",
      publicScheme: "https",
    });

    const port = await startTestServer(t, handler);

    const healthOtherHost = await sendRawRequest(port, "/health", "GET", {
      Host: "unknown.portfolio.example.com",
    });
    assert.equal(healthOtherHost.status, 200);
    assert.deepEqual(JSON.parse(healthOtherHost.body), { ok: true });

    const hubViaForwarded = await sendRawRequest(port, "/", "GET", {
      Host: "internal-container:3000",
      "X-Forwarded-Host": "PORTFOLIO.EXAMPLE.COM:443",
    });
    assert.equal(hubViaForwarded.status, 200);
    assert.equal(hubViaForwarded.body, "<h1>Hub</h1>");

    for (const targetPath of ["/", "/api/projects", "/styles.css"]) {
      const fallbackRes = await sendRawRequest(port, targetPath, "GET", {
        Host: "unknown.portfolio.example.com:8443",
      });
      assert.equal(fallbackRes.status, 404);
      assert.match(fallbackRes.headers["content-type"], /text\/html/);
      assert.match(fallbackRes.body, /unknown\.portfolio\.example\.com/);
      assert.match(
        fallbackRes.body,
        /href="https:\/\/portfolio\.example\.com\/"/
      );
      assert.match(fallbackRes.body, /href="\/__kompilasi\/styles\.css"/);
    }
  });

  it("serves shared fallback styling at /__kompilasi/styles.css on any host without colliding with /styles.css", async (t) => {
    const tempPublicDir = await fs.mkdtemp(
      path.join(os.tmpdir(), "kompilasi-styles-")
    );
    t.after(async () => {
      await fs.rm(tempPublicDir, { recursive: true, force: true });
    });

    const realStyles = await fs.readFile(
      path.resolve(__dirname, "..", "public", "styles.css"),
      "utf8"
    );

    const handler = createPortalHandler({
      catalog: {
        getSnapshot: async () => ({ projects: [] }),
      },
      publicDir: tempPublicDir,
      baseDomain: "example.com",
      publicScheme: "https",
    });

    const port = await startTestServer(t, handler);

    const unmatchedCssRes = await sendRawRequest(
      port,
      "/__kompilasi/styles.css",
      "GET",
      { Host: "unknown.example.com" }
    );
    assert.equal(unmatchedCssRes.status, 200);
    assert.match(unmatchedCssRes.headers["content-type"], /text\/css/);
    assert.equal(unmatchedCssRes.body, realStyles);
    assert.match(unmatchedCssRes.body, /--accent:/);
    assert.match(unmatchedCssRes.body, /\.fallback-card/);

    const baseCssRes = await sendRawRequest(
      port,
      "/__kompilasi/styles.css",
      "GET",
      { Host: "example.com" }
    );
    assert.equal(baseCssRes.status, 200);
    assert.match(baseCssRes.headers["content-type"], /text\/css/);

    const projectStylesRes = await sendRawRequest(port, "/styles.css", "GET", {
      Host: "unknown.example.com",
    });
    assert.equal(projectStylesRes.status, 404);
    assert.match(projectStylesRes.headers["content-type"], /text\/html/);
  });

  it("enriches 404 FallbackPage with title and sanitized http/https repo for non-hidden offline projects", async (t) => {
    const tempPublicDir = await fs.mkdtemp(
      path.join(os.tmpdir(), "kompilasi-enrich-")
    );
    t.after(async () => {
      await fs.rm(tempPublicDir, { recursive: true, force: true });
    });

    const handler = createPortalHandler({
      catalog: {
        getSnapshot: async () => ({
          projects: [
            {
              slug: "ims",
              host: "ims.example.com",
              title: "Inventory Management",
              repo: "https://github.com/example/ims?tab=readme&v=1",
              status: "offline",
            },
            {
              slug: "norepo",
              host: "norepo.example.com",
              title: "Offline Without Repo",
              repo: null,
              status: "offline",
            },
            {
              slug: "secret",
              host: "secret.example.com",
              title: "Secret Hidden Offline",
              repo: "https://github.com/example/secret",
              status: "offline",
              hidden: true,
            },
            {
              slug: "live",
              host: "live.example.com",
              title: "Live Online Project",
              repo: "https://github.com/example/live",
              status: "online",
            },
          ],
        }),
      },
      publicDir: tempPublicDir,
      baseDomain: "example.com",
      publicScheme: "https",
    });

    const port = await startTestServer(t, handler);

    const imsRes = await sendRawRequest(port, "/", "GET", {
      Host: "ims.example.com",
    });
    assert.equal(imsRes.status, 404);
    assert.match(imsRes.headers["content-type"], /text\/html/);
    assert.match(imsRes.body, /Inventory Management/);
    assert.match(
      imsRes.body,
      /href="https:\/\/github\.com\/example\/ims\?tab=readme&amp;v=1"/
    );
    assert.match(imsRes.body, /href="https:\/\/example\.com\/"/);

    const noRepoRes = await sendRawRequest(port, "/about", "GET", {
      Host: "norepo.example.com",
    });
    assert.equal(noRepoRes.status, 404);
    assert.match(noRepoRes.body, /Offline Without Repo/);
    assert.doesNotMatch(noRepoRes.body, /Repository/i);

    const hiddenRes = await sendRawRequest(port, "/", "GET", {
      Host: "secret.example.com",
    });
    assert.equal(hiddenRes.status, 404);
    assert.doesNotMatch(hiddenRes.body, /Secret Hidden Offline/);
    assert.doesNotMatch(hiddenRes.body, /github\.com\/example\/secret/);

    const onlineRes = await sendRawRequest(port, "/", "GET", {
      Host: "live.example.com",
    });
    assert.equal(onlineRes.status, 404);
    assert.doesNotMatch(onlineRes.body, /Live Online Project/);

    const multiLabelRes = await sendRawRequest(port, "/", "GET", {
      Host: "v2.ims.example.com",
    });
    assert.equal(multiLabelRes.status, 404);
    assert.doesNotMatch(multiLabelRes.body, /Inventory Management/);
  });

  it("HTML-escapes dynamic values and rejects unsafe non-http(s) repo URLs on FallbackPage", async (t) => {
    const tempPublicDir = await fs.mkdtemp(
      path.join(os.tmpdir(), "kompilasi-xss-")
    );
    t.after(async () => {
      await fs.rm(tempPublicDir, { recursive: true, force: true });
    });

    const handler = createPortalHandler({
      catalog: {
        getSnapshot: async () => ({
          projects: [
            {
              slug: "xss-js",
              host: "xss-js.example.com",
              title: '<script>alert("title")</script>',
              repo: "javascript:alert(document.cookie)",
              status: "offline",
            },
            {
              slug: "xss-data",
              host: "xss-data.example.com",
              title: "Data URI Project",
              repo: "data:text/html,<script>alert(1)</script>",
              status: "offline",
            },
          ],
        }),
      },
      publicDir: tempPublicDir,
      baseDomain: "example.com",
      publicScheme: "https",
    });

    const port = await startTestServer(t, handler);

    const jsRepoRes = await sendRawRequest(port, "/", "GET", {
      Host: "xss-js.example.com",
    });
    assert.equal(jsRepoRes.status, 404);
    assert.doesNotMatch(jsRepoRes.body, /<script>alert\("title"\)<\/script>/);
    assert.match(
      jsRepoRes.body,
      /&lt;script&gt;alert\(&quot;title&quot;\)&lt;\/script&gt;/
    );
    assert.doesNotMatch(jsRepoRes.body, /javascript:/i);

    const dataRepoRes = await sendRawRequest(port, "/", "GET", {
      Host: "xss-data.example.com",
    });
    assert.equal(dataRepoRes.status, 404);
    assert.match(dataRepoRes.body, /Data URI Project/);
    assert.doesNotMatch(dataRepoRes.body, /data:text\/html/i);

    const hostXssRes = await sendRawRequest(port, "/", "GET", {
      "X-Forwarded-Host": '<img src=x onerror="alert(1)">.example.com',
    });
    assert.equal(hostXssRes.status, 404);
    assert.doesNotMatch(hostXssRes.body, /<img src=x/);
    assert.match(
      hostXssRes.body,
      /&lt;img src=x onerror=&quot;alert\(1\)&quot;&gt;\.example\.com/
    );
  });

  it("wires BASE_DOMAIN and PUBLIC_SCHEME from createPortalServer config into host dispatch", async (t) => {
    const tempPublicDir = await fs.mkdtemp(
      path.join(os.tmpdir(), "kompilasi-server-wire-")
    );
    await fs.writeFile(
      path.join(tempPublicDir, "index.html"),
      "<h1>Wired Hub</h1>",
      "utf8"
    );
    t.after(async () => {
      await fs.rm(tempPublicDir, { recursive: true, force: true });
    });

    const { handler } = createPortalServer({
      env: {
        BASE_DOMAIN: "hub.example.org",
        PUBLIC_SCHEME: "https",
        PORTFOLIO_OWNER: "Abid",
      },
      publicDir: tempPublicDir,
      loadRouters: async () => ({ ok: true, routes: [] }),
      loadMetadata: async () => ({
        dormant: {
          title: "Dormant App",
          repo: "https://github.com/example/dormant",
          showWhenOffline: true,
        },
      }),
    });

    const port = await startTestServer(t, handler);

    const hubRes = await sendRawRequest(port, "/", "GET", {
      Host: "hub.example.org",
    });
    assert.equal(hubRes.status, 200);
    assert.equal(hubRes.body, "<h1>Wired Hub</h1>");

    const fallbackRes = await sendRawRequest(port, "/", "GET", {
      Host: "dormant.hub.example.org",
    });
    assert.equal(fallbackRes.status, 404);
    assert.match(fallbackRes.body, /Dormant App/);
    assert.match(fallbackRes.body, /href="https:\/\/hub\.example\.org\/"/);
    assert.match(
      fallbackRes.body,
      /href="https:\/\/github\.com\/example\/dormant"/
    );
  });

  it("wires TRAEFIK_API_URL and IGNORED_SUBDOMAINS through createPortalServer into /api/projects", async (t) => {
    const traefikServer = http.createServer((req, res) => {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(
        JSON.stringify([
          {
            name: "portal@docker",
            status: "enabled",
            provider: "docker",
            service: "portal@docker",
            rule: "Host(`hub.example.org`)",
          },
          {
            name: "admin-ui@docker",
            status: "enabled",
            provider: "docker",
            service: "admin-ui@docker",
            rule: "Host(`admin.hub.example.org`)",
          },
          {
            name: "ims-app@docker",
            status: "enabled",
            provider: "docker",
            service: "ims-app@docker",
            rule: "Host(`ims.hub.example.org`)",
          },
        ])
      );
    });
    await new Promise((resolve) => traefikServer.listen(0, "127.0.0.1", resolve));
    t.after(
      () =>
        new Promise((resolve) => {
          traefikServer.close(resolve);
        })
    );
    const traefikPort = traefikServer.address().port;

    const tempPublicDir = await fs.mkdtemp(
      path.join(os.tmpdir(), "kompilasi-server-traefik-")
    );
    t.after(async () => {
      await fs.rm(tempPublicDir, { recursive: true, force: true });
    });

    const { handler } = createPortalServer({
      env: {
        BASE_DOMAIN: "hub.example.org",
        PUBLIC_SCHEME: "https",
        TRAEFIK_API_URL: `http://127.0.0.1:${traefikPort}/api/http/routers`,
        IGNORED_SUBDOMAINS: "admin",
      },
      publicDir: tempPublicDir,
      loadMetadata: async () => ({}),
    });

    const port = await startTestServer(t, handler);
    const res = await sendRawRequest(port, "/api/projects", "GET", {
      Host: "hub.example.org",
    });

    assert.equal(res.status, 200);
    const body = JSON.parse(res.body);
    assert.equal(body.traefikConnected, true);
    assert.deepEqual(
      body.projects.map((p) => p.slug),
      ["ims"]
    );
  });

  it("serves SPA routes via index.html fallback and exposes /api/profile with graceful error handling", async (t) => {
    const warnMock = t.mock.method(console, "warn", () => {});
    const tempDistDir = await fs.mkdtemp(
      path.join(os.tmpdir(), "kompilasi-spa-")
    );
    const brokenProfilePath = path.join(tempDistDir, "profile.json");
    await fs.writeFile(
      path.join(tempDistDir, "index.html"),
      "<div id='root'>SPA</div>",
      "utf8"
    );
    await fs.writeFile(brokenProfilePath, "{ invalid json", "utf8");
    t.after(async () => {
      await fs.rm(tempDistDir, { recursive: true, force: true });
    });

    const { createFileProfileLoader, createProfileStore } = require("../lib/profile");
    const profileStore = createProfileStore({
      loadProfile: createFileProfileLoader(brokenProfilePath),
      config: { PORTFOLIO_OWNER: "Abid Romadhon" },
    });

    const handler = createPortalHandler({
      catalog: { getSnapshot: async () => ({ projects: [] }) },
      profileStore,
      publicDir: tempDistDir,
      baseDomain: "example.com",
      publicScheme: "https",
    });

    const port = await startTestServer(t, handler);

    const spaRouteRes = await sendRawRequest(
      port,
      "/projects/inquiry-tagihan",
      "GET",
      { Host: "example.com" }
    );
    assert.equal(spaRouteRes.status, 200);
    assert.match(spaRouteRes.headers["content-type"], /text\/html/);
    assert.equal(spaRouteRes.body, "<div id='root'>SPA</div>");

    const missingAssetRes = await sendRawRequest(
      port,
      "/assets/missing.js",
      "GET",
      { Host: "example.com" }
    );
    assert.equal(missingAssetRes.status, 404);

    const profileRes = await sendRawRequest(port, "/api/profile", "GET", {
      Host: "example.com",
    });
    assert.equal(profileRes.status, 200);
    const profileBody = JSON.parse(profileRes.body);
    assert.equal(profileBody.profileOk, false);
    assert.equal(profileBody.profile.name, "Abid Romadhon");
    assert.equal(warnMock.mock.callCount(), 1);
  });
});
