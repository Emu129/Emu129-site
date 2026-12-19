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
