"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");

const {
  createTraefikRouterAdapter,
  parseIgnoredSubdomains,
} = require("../lib/traefik-adapter");
const { loadConfig } = require("../server");

async function startTraefikMockServer(t, handler) {
  const server = http.createServer(handler);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(
    () =>
      new Promise((resolve) => {
        server.close(resolve);
      })
  );
  const { port } = server.address();
  return `http://127.0.0.1:${port}/api/http/routers`;
}

describe("TraefikRouterAdapter", () => {
  it("fetches enabled routers and returns normalized { routerName, slug, host } entries", async (t) => {
    const apiUrl = await startTraefikMockServer(t, (req, res) => {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(
        JSON.stringify([
          {
            name: "ims@docker",
            status: "enabled",
            provider: "docker",
            service: "ims@docker",
            rule: "Host(`IMS.Portfolio.Example.COM`)",
          },
        ])
      );
    });

    const loadRouters = createTraefikRouterAdapter({
      traefikApiUrl: apiUrl,
      baseDomain: "Portfolio.Example.COM",
    });

    const result = await loadRouters();

    assert.deepEqual(result, {
      ok: true,
      routes: [
        {
          routerName: "ims@docker",
          slug: "ims",
          host: "ims.portfolio.example.com",
        },
      ],
    });
  });

  it("parses multi-argument Host(...) rules, multiple Host(...) clauses, and ignores HostRegexp/HostSNI", async (t) => {
    const apiUrl = await startTraefikMockServer(t, (req, res) => {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(
        JSON.stringify([
          {
            name: "multi-arg@docker",
            status: "enabled",
            provider: "docker",
            service: "multi-arg@docker",
            rule: "Host(`alpha.localhost`, `beta.localhost`) && PathPrefix(`/api`)",
          },
          {
            name: "multi-clause@docker",
            status: "enabled",
            provider: "docker",
            service: "multi-clause@docker",
            rule: "(Host(`gamma.localhost`) || Host(`delta.localhost`) || Host(`gamma.localhost`)) && Headers(`X-Env`, `prod`)",
          },
          {
            name: "regex-only@docker",
            status: "enabled",
            provider: "docker",
            service: "regex-only@docker",
            rule: "HostRegexp(`{subdomain:[a-z]+}.localhost`) && HostSNI(`ignored.localhost`)",
          },
        ])
      );
    });

    const loadRouters = createTraefikRouterAdapter({
      traefikApiUrl: apiUrl,
      baseDomain: "localhost",
    });

    const result = await loadRouters();

    assert.deepEqual(result, {
      ok: true,
      routes: [
        { routerName: "multi-arg@docker", slug: "alpha", host: "alpha.localhost" },
        { routerName: "multi-arg@docker", slug: "beta", host: "beta.localhost" },
        { routerName: "multi-clause@docker", slug: "gamma", host: "gamma.localhost" },
        { routerName: "multi-clause@docker", slug: "delta", host: "delta.localhost" },
      ],
    });
  });

  it("excludes infrastructure and non-project routes structurally without hardcoded router names", async (t) => {
    const apiUrl = await startTraefikMockServer(t, (req, res) => {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(
        JSON.stringify([
          null,
          {
            name: "renamed-hub@docker",
            status: "enabled",
            provider: "docker",
            service: "portal@docker",
            rule: "Host(`portfolio.example.com`)",
          },
          {
            name: "renamed-www@docker",
            status: "enabled",
            provider: "docker",
            service: "portal@docker",
            rule: "Host(`www.portfolio.example.com`)",
          },
          {
            name: "renamed-catchall@docker",
            status: "enabled",
            provider: "docker",
            service: "portal@docker",
            rule: "PathPrefix(`/`)",
          },
          {
            name: "internal-provider@internal",
            status: "enabled",
            provider: "internal",
            service: "dashboard@internal",
            rule: "Host(`traefik.portfolio.example.com`)",
          },
          {
            name: "api-service@file",
            status: "enabled",
            provider: "file",
            service: "api@internal",
            rule: "Host(`api-ui.portfolio.example.com`)",
          },
          {
            name: "disabled-app@docker",
            status: "disabled",
            provider: "docker",
            service: "disabled-app@docker",
            rule: "Host(`disabled.portfolio.example.com`)",
          },
          {
            name: "nested-subdomain@docker",
            status: "enabled",
            provider: "docker",
            service: "nested-subdomain@docker",
            rule: "Host(`api.v2.portfolio.example.com`)",
          },
          {
            name: "other-domain@docker",
            status: "enabled",
            provider: "docker",
            service: "other-domain@docker",
            rule: "Host(`app.otherdomain.com`)",
          },
          {
            name: "fallback@docker",
            status: "enabled",
            provider: "docker",
            service: "fallback@docker",
            rule: "Host(`demo.portfolio.example.com`)",
          },
        ])
      );
    });

    const loadRouters = createTraefikRouterAdapter({
      traefikApiUrl: apiUrl,
      baseDomain: "portfolio.example.com",
    });

    const result = await loadRouters();

    assert.deepEqual(result, {
      ok: true,
      routes: [
        {
          routerName: "fallback@docker",
          slug: "demo",
          host: "demo.portfolio.example.com",
        },
      ],
    });
  });

  it("excludes any ProjectSlug configured in IGNORED_SUBDOMAINS via loadConfig or adapter options", async (t) => {
    const apiUrl = await startTraefikMockServer(t, (req, res) => {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(
        JSON.stringify([
          {
            name: "traefik-ui@docker",
            status: "enabled",
            provider: "docker",
            service: "traefik@docker",
            rule: "Host(`traefik.portfolio.example.com`)",
          },
          {
            name: "admin-panel@docker",
            status: "enabled",
            provider: "docker",
            service: "admin@docker",
            rule: "Host(`admin.portfolio.example.com`, `ims.portfolio.example.com`)",
          },
          {
            name: "status-page@docker",
            status: "enabled",
            provider: "docker",
            service: "status@docker",
            rule: "Host(`STATUS.portfolio.example.com`)",
          },
        ])
      );
    });

    const config = loadConfig({
      BASE_DOMAIN: "portfolio.example.com",
      TRAEFIK_API_URL: apiUrl,
      IGNORED_SUBDOMAINS: " Traefik , , admin , STATUS ",
    });

    assert.deepEqual(config.IGNORED_SUBDOMAINS, ["traefik", "admin", "status"]);
    assert.deepEqual(parseIgnoredSubdomains("  "), []);

    const loadRouters = createTraefikRouterAdapter({
      traefikApiUrl: config.TRAEFIK_API_URL,
      baseDomain: config.BASE_DOMAIN,
      ignoredSubdomains: config.IGNORED_SUBDOMAINS,
    });

    const result = await loadRouters();
    assert.deepEqual(result, {
      ok: true,
      routes: [
        {
          routerName: "admin-panel@docker",
          slug: "ims",
          host: "ims.portfolio.example.com",
        },
      ],
    });

    const loadRoutersFromString = createTraefikRouterAdapter({
      traefikApiUrl: apiUrl,
      baseDomain: "portfolio.example.com",
      ignoredSubdomains: "traefik, admin",
    });

    const stringResult = await loadRoutersFromString();
    assert.deepEqual(stringResult.routes.map((r) => r.slug), ["ims", "status"]);
  });

  it("returns { ok: false, routes: [] } on HTTP errors, invalid payloads, network failures, and timeouts", async (t) => {
    const httpErrorUrl = await startTraefikMockServer(t, (req, res) => {
      res.writeHead(503, { "Content-Type": "text/plain" });
      res.end("Service Unavailable");
    });
    assert.deepEqual(
      await createTraefikRouterAdapter({ traefikApiUrl: httpErrorUrl })(),
      { ok: false, routes: [] }
    );

    const invalidJsonUrl = await startTraefikMockServer(t, (req, res) => {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end("{not valid json");
    });
    assert.deepEqual(
      await createTraefikRouterAdapter({ traefikApiUrl: invalidJsonUrl })(),
      { ok: false, routes: [] }
    );

    const nonArrayUrl = await startTraefikMockServer(t, (req, res) => {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ message: "unexpected object" }));
    });
    assert.deepEqual(
      await createTraefikRouterAdapter({ traefikApiUrl: nonArrayUrl })(),
      { ok: false, routes: [] }
    );

    // Bind and immediately close an ephemeral server to get a guaranteed refused port
    const closedServer = http.createServer();
    await new Promise((resolve) => closedServer.listen(0, "127.0.0.1", resolve));
    const closedPort = closedServer.address().port;
    await new Promise((resolve) => closedServer.close(resolve));

    assert.deepEqual(
      await createTraefikRouterAdapter({
        traefikApiUrl: `http://127.0.0.1:${closedPort}/api/http/routers`,
      })(),
      { ok: false, routes: [] }
    );

    let pendingTimer;
    const slowUrl = await startTraefikMockServer(t, (req, res) => {
      pendingTimer = setTimeout(() => {
        if (!res.writableEnded) {
          res.writeHead(200, { "Content-Type": "application/json" });
          res.end("[]");
        }
      }, 300);
      req.on("close", () => clearTimeout(pendingTimer));
    });
    t.after(() => clearTimeout(pendingTimer));

    assert.deepEqual(
      await createTraefikRouterAdapter({
        traefikApiUrl: slowUrl,
        timeoutMs: 40,
      })(),
      { ok: false, routes: [] }
    );
  });
});
