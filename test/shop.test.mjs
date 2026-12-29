import assert from "node:assert/strict";
import { test } from "node:test";

import { page } from "../src/layout.mjs";
import { SERVICES, SUBSCRIPTIONS, shopPage } from "../src/shop.mjs";

test("the shop shows every offer, none of them for sale", () => {
  const html = shopPage();
  for (const offer of [...SUBSCRIPTIONS, ...SERVICES]) assert.ok(html.includes(`<strong>${offer.title}</strong>`), offer.title);
  assert.equal(html.match(/Non dispo/g).length, SUBSCRIPTIONS.length + SERVICES.length);
  assert.doesNotMatch(html, /<(a|button|form)\b/);
});

test("the shop is in the menu of every page", () => {
  const html = page({ site: { name: "Alaxar", tagline: "", playPath: "/play" }, wiki: [], title: "Boutique", active: "shop", body: "" });
  assert.match(html, /<a href="\/shop\/" class="active">Boutique<\/a>/);
});
