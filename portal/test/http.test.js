"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");

const { createPortalHandler } = require("../server");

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

function sendRawRequest(port, reqPath, method = "GET") {
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        hostname: "127.0.0.1",
        port,
        path: reqPath,
        method,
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
    });

    const port = await startTestServer(t, handler);

    const healthRes = await sendRawRequest(port, "/health");
    assert.equal(healthRes.status, 200);
    assert.match(healthRes.headers["content-type"], /application\/json/);
    assert.equal(healthRes.headers["cache-control"], "no-store");
    assert.deepEqual(JSON.parse(healthRes.body), { ok: true });

    const projectsRes = await sendRawRequest(port, "/api/projects");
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
    });

    const port = await startTestServer(t, handler);

    const indexRes = await sendRawRequest(port, "/");
    assert.equal(indexRes.status, 200);
    assert.match(indexRes.headers["content-type"], /text\/html/);
    assert.equal(indexRes.body, "<h1>Portal</h1>");

    const cssRes = await sendRawRequest(port, "/styles.css");
    assert.equal(cssRes.status, 200);
    assert.match(cssRes.headers["content-type"], /text\/css/);
    assert.equal(cssRes.body, "body { color: #fff; }");

    const missingRes = await sendRawRequest(port, "/does-not-exist.js");
    assert.equal(missingRes.status, 404);

    const traversalRes = await sendRawRequest(port, "/../secret.txt");
    assert.equal(traversalRes.status, 403);

    const encodedTraversalRes = await sendRawRequest(port, "/%2e%2e/secret.txt");
    assert.equal(encodedTraversalRes.status, 403);

    const parentTraversalRes = await sendRawRequest(port, "/..");
    assert.equal(parentTraversalRes.status, 403);

    const malformedEncodingRes = await sendRawRequest(port, "/%ZZ");
    assert.equal(malformedEncodingRes.status, 400);
  });
});
