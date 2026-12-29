import assert from "node:assert/strict";
import { test } from "node:test";

import { SECTIONS, encyclopediaPage } from "../src/encyclopedia.mjs";

test("the encyclopedia has a monsters, an items, a sets and a dungeons section, with English addresses", () => {
  assert.deepEqual(SECTIONS.map((section) => section.key), ["monsters", "items", "sets", "dungeons"]);
});

test("the encyclopedia home links every section and needs no script", () => {
  const html = encyclopediaPage();
  for (const section of SECTIONS) assert.match(html, new RegExp(`href="/encyclopedia/${section.key}/"`));
  assert.doesNotMatch(html, /data-section=/);
});

test("a section page is a shell the script fills, with its tab active", () => {
  const html = encyclopediaPage("items");
  assert.match(html, /data-encyclopedia data-section="items"/);
  assert.match(html, /<a href="\/encyclopedia\/items\/" data-tab="items" class="active">Objets<\/a>/);
  assert.match(html, /<h1>Les objets<\/h1>/);
});
