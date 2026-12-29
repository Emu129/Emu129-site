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
    [["newer", "2026-03-04", "/img/n.png"], ["older", "2026-01-02", "/img/news/news.png"]]);
});

test("a news without title is refused", async () => {
  const directory = await mkdtemp(path.join(tmpdir(), "news-"));
  await writeFile(path.join(directory, "2026-01-02-x.md"), "Texte");
  await assert.rejects(loadNews(directory), /missing title/);
});

test("french dates of the changelog headings", async () => {
  const { parseFrenchDate, slugify } = await import("../src/content.mjs");
  assert.equal(parseFrenchDate("19 décembre 2026"), "2026-12-19");
  assert.equal(parseFrenchDate("1er août 2026"), "2026-08-01");
  assert.equal(parseFrenchDate("Version 1.2"), null);
  assert.equal(slugify("Version 1.2 : été"), "version-1-2-ete");
});

test("a news gets the badge of its category unless it has its own icon", async () => {
  const directory = await mkdtemp(path.join(tmpdir(), "news-"));
  await writeFile(path.join(directory, "2026-01-02-a.md"), "---\ntitle: A\ncategory: maj\n---\nA");
  await writeFile(path.join(directory, "2026-01-03-b.md"), "---\ntitle: B\nicon: /img/b.png\n---\nB");
  await writeFile(path.join(directory, "2026-01-04-c.md"), "---\ntitle: C\n---\nC");
  const news = await loadNews(directory);
  assert.deepEqual(news.map((item) => [item.slug, item.category, item.icon]),
    [["c", "news", "/img/news/news.png"], ["b", "news", "/img/b.png"], ["a", "maj", "/img/news/maj.png"]]);
});

test("an unknown category is refused", async () => {
  const directory = await mkdtemp(path.join(tmpdir(), "news-"));
  await writeFile(path.join(directory, "2026-01-02-x.md"), "---\ntitle: X\ncategory: promo\n---\nX");
  await assert.rejects(loadNews(directory), /unknown category promo/);
});

test("changelog sections have anchors, dates and excerpts", async () => {
  const { loadChangelog } = await import("../src/content.mjs");
  const directory = await mkdtemp(path.join(tmpdir(), "changelog-"));
  const file = path.join(directory, "changelog.md");
  await writeFile(file, "Intro.\n\n## 1.2.0 - 29 décembre 2026\n\n- Ouverture.\n\n## 19 décembre 2026\n\n- Métiers.\n- Forgemagie.\n\n## Version 0.1\n\n- Début.\n");
  const changelog = await loadChangelog(file);
  assert.deepEqual(changelog.sections.map((section) => [section.anchor, section.date, section.excerpt]),
    [["1-2-0", "2026-12-29", "Ouverture."], ["2026-12-19", "2026-12-19", "Métiers. Forgemagie."], ["version-0-1", null, "Début."]]);
  assert.ok(changelog.html.includes('<h2 id="2026-12-19">19 décembre 2026</h2>'));
});
