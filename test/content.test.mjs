import assert from "node:assert/strict";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";

import { excerpt, loadNews, parseFrontMatter } from "../src/content.mjs";

test("parses the front matter and keeps the body", () => {
  const { data, body } = parseFrontMatter("---\ntitle: \"Bonjour : le monde\"\nicon: /img/a.png\n---\nTexte\n");
  assert.deepEqual(data, { title: "Bonjour : le monde", icon: "/img/a.png" });
  assert.equal(body, "Texte\n");
});

test("a file without front matter is all body", () => {
  assert.deepEqual(parseFrontMatter("Texte"), { data: {}, body: "Texte" });
});

test("the excerpt is the first paragraph, as plain text", () => {
  assert.equal(excerpt("## Titre\n\nUn [lien](/x) et **du gras**.\n\nSuite."), "Un lien et du gras.");
  assert.equal(excerpt("a".repeat(20), 10), `${"a".repeat(9)}…`);
});

test("news come newest first, dated by their file name", async () => {
  const directory = await mkdtemp(path.join(tmpdir(), "news-"));
  await writeFile(path.join(directory, "2026-01-02-older.md"), "---\ntitle: Older\n---\nA");
  await writeFile(path.join(directory, "2026-03-04-newer.md"), "---\ntitle: Newer\nicon: /img/n.png\n---\nB");
  const news = await loadNews(directory);
  assert.deepEqual(news.map((item) => [item.slug, item.date, item.icon]),
    [["newer", "2026-03-04", "/img/n.png"], ["older", "2026-01-02", ""]]);
});

test("a news without title is refused", async () => {
  const directory = await mkdtemp(path.join(tmpdir(), "news-"));
  await writeFile(path.join(directory, "2026-01-02-x.md"), "Texte");
  await assert.rejects(loadNews(directory), /missing title/);
});
