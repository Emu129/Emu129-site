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

test("every offer has its own icon, and there is no transfer between servers", () => {
  const icons = [...SUBSCRIPTIONS, ...SERVICES].map((offer) => offer.icon);
  for (const icon of icons) assert.match(icon, /^<svg class="shop-icon"/);
  assert.equal(new Set(icons).size, icons.length);
  assert.doesNotMatch(shopPage(), /serveur/i);
});

test("the shop is in the menu of every page", () => {
  const html = page({ site: { name: "Alaxar", tagline: "", playPath: "/play" }, wiki: [], title: "Boutique", active: "shop", body: "" });
  assert.match(html, /<a href="\/shop\/" class="active" aria-current="page">Boutique<\/a>/);
});
