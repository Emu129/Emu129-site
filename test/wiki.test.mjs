import assert from "node:assert/strict";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { loadWiki } from "../src/content.mjs";

const wikiDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "content", "wiki");

test("game master pages live apart from the public wiki", async () => {
  const [publicPages, adminPages] = await Promise.all([loadWiki(wikiDir), loadWiki(path.join(wikiDir, "admin"))]);
  assert.deepEqual(adminPages.map((page) => page.slug), ["console", "panel"]);
  for (const page of publicPages) {
    assert.doesNotMatch(page.html, /MOBSPAWN|Maj \+ clic/, `${page.slug} shows game master content`);
  }
});
