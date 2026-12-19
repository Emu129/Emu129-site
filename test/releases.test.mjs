import assert from "node:assert/strict";
import { test } from "node:test";

import { latestRelease, pickAssets } from "../src/releases.mjs";

const ASSETS = [
  { name: "Dofus-1.0.10.dmg", size: 313809548, browser_download_url: "https://x/mac.dmg" },
  { name: "Dofus-Linux-1.0.10.tar.gz", size: 226715645, browser_download_url: "https://x/linux.tar.gz" },
  { name: "Dofus-Setup-1.0.10.exe", size: 206312387, browser_download_url: "https://x/setup.exe" },
];

test("each platform gets its file of the release", () => {
  assert.deepEqual(Object.fromEntries(Object.entries(pickAssets(ASSETS)).map(([key, asset]) => [key, asset.url])),
    { windows: "https://x/setup.exe", mac: "https://x/mac.dmg", linux: "https://x/linux.tar.gz" });
});

test("the latest release is read from the GitHub API", async () => {
  const release = await latestRelease("Org/Repo", {
    fetchImpl: async (url) => {
      assert.equal(url, "https://api.github.com/repos/Org/Repo/releases/latest");
      return { ok: true, json: async () => ({ tag_name: "v1.0.10", html_url: "https://x/v1.0.10", assets: ASSETS }) };
    },
  });
  assert.equal(release.version, "v1.0.10");
  assert.equal(release.assets.windows.size, 206312387);
});

test("without the API the buttons lead to the releases page", async () => {
  const release = await latestRelease("Org/Repo", { fetchImpl: async () => ({ ok: false, status: 403 }) });
  assert.deepEqual(release, { repo: "Org/Repo", version: "", url: "https://github.com/Org/Repo/releases/latest", assets: {} });
});
