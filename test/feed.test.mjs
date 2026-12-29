import assert from "node:assert/strict";
import { test } from "node:test";

import { newsFeed, rfc822 } from "../src/feed.mjs";

test("dates use the RFC 822 form the game client reads", () => {
  assert.equal(rfc822("2026-12-04"), "Fri, 4 Dec 2026 00:00:00 GMT");
  assert.equal(rfc822("2026-01-20"), "Tue, 20 Jan 2026 00:00:00 GMT");
});

test("the feed links each news to its page, with absolute addresses", () => {
  const xml = newsFeed({
    siteUrl: "https://example.org/",
    siteName: "Emu & co",
    news: [{ slug: "hello", title: "Mise à jour <1.2>", date: "2026-12-04", icon: "/img/i.png", excerpt: "Résumé" }],
  });
  assert.ok(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel>'));
  assert.ok(xml.includes("<title>Emu &amp; co</title>"));
  assert.ok(xml.includes("<item><title>Mise à jour &lt;1.2&gt;</title><link>https://example.org/news/hello/</link>"));
  assert.ok(xml.includes("<pubDate>Fri, 4 Dec 2026 00:00:00 GMT</pubDate><icon>https://example.org/img/i.png</icon>"));
  assert.ok(xml.endsWith("</channel></rss>\n"));
});

test("dated changelog sections join the news in the feed, newest first", async () => {
  const { feedEntries } = await import("../src/feed.mjs");
  const entries = feedEntries(
    [{ slug: "a", title: "A", date: "2026-12-19", icon: "/img/news/news.png", excerpt: "" },
      { slug: "b", title: "B", date: "2026-12-01", icon: "/img/news/maj.png", excerpt: "" }],
    [{ heading: "1.2.0 - 20 décembre 2026", version: "1.2.0", anchor: "1-2-0", date: "2026-12-20", excerpt: "Ouverture." },
      { heading: "19 décembre 2026", anchor: "2026-12-19", date: "2026-12-19", excerpt: "Métiers." },
      { heading: "18 décembre 2026", anchor: "2026-12-18", date: "2026-12-18", excerpt: "Banque." },
      { heading: "Version 0.1", anchor: "version-0-1", date: null, excerpt: "" }]);
  assert.deepEqual(entries.map((entry) => [entry.title, entry.path, entry.icon]), [
    ["Alaxar 1.2.0", "/changelog/#1-2-0", "/img/news/changelog.png"],
    ["A", "/news/a/", "/img/news/news.png"],
    ["Changelog du 19 décembre 2026", "/changelog/#2026-12-19", "/img/news/changelog.png"],
    ["Changelog du 18 décembre 2026", "/changelog/#2026-12-18", "/img/news/changelog.png"],
    ["B", "/news/b/", "/img/news/maj.png"],
  ]);
});
