import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { getLaunchableUrl, getSafeScreenshots } from "../src/projectLinks.ts";

describe("projectLinks helpers", () => {
  it("allows live launch URLs for online hosted apps and standalone mobile/external apps, while blocking offline apps and unsafe protocols", () => {
    assert.equal(
      getLaunchableUrl({ status: "online", url: "https://ims.abidromadhon.web.id" }),
      "https://ims.abidromadhon.web.id/"
    );
    assert.equal(
      getLaunchableUrl({
        status: "standalone",
        url: "https://bmi.example.com",
      }),
      "https://bmi.example.com/"
    );
    assert.equal(
      getLaunchableUrl({
        status: "standalone",
        url: "https://play.google.com/store/apps/details?id=com.example.app",
      }),
      "https://play.google.com/store/apps/details?id=com.example.app"
    );
    assert.equal(
      getLaunchableUrl({ status: "offline", url: "https://ims.abidromadhon.web.id" }),
      null
    );
    assert.equal(
      getLaunchableUrl({ status: "standalone", url: "javascript:alert(1)" }),
      null
    );
    assert.equal(
      getLaunchableUrl({ status: "standalone", url: null }),
      null
    );
  });

  it("filters screenshots to valid http/https URLs or single-slash root-relative paths", () => {
    const safe = getSafeScreenshots({
      screenshots: [
        { src: "https://cdn.example.com/1.png", alt: "Shot 1" },
        { src: "/images/shot-2.png", alt: "Shot 2" },
        { src: "//evil.example.com/steal.png", alt: "Protocol-relative" },
        { src: "/\\evil.example.com/steal.png", alt: "Backslash-relative" },
        { src: "javascript:alert(1)", alt: "XSS" },
        { src: "data:text/html,<script>alert(1)</script>", alt: "Data" },
      ],
    });

    assert.deepEqual(safe, [
      { src: "https://cdn.example.com/1.png", alt: "Shot 1" },
      { src: "/images/shot-2.png", alt: "Shot 2" },
    ]);
    assert.deepEqual(getSafeScreenshots({}), []);
  });
});
