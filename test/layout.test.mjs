import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { JSDOM } from "jsdom";

import { newsTabs, page } from "../src/layout.mjs";
import { open } from "./support/browser.mjs";

const wiki = [{ slug: "getting-started", title: "Premiers pas" }, { slug: "commands", title: "Commandes" }];

function render(active) {
  const html = page({ site: { name: "Alaxar", tagline: "", playPath: "/play" }, wiki, title: "Page", active, body: "" });
  return new JSDOM(html).window.document;
}

function links(document, selector) {
  return [...document.querySelectorAll(`${selector} a`)].map((link) => link.getAttribute("href"));
}

test("the menu holds the sections only", () => {
  assert.deepEqual(links(render("home"), ".menu"),
    ["/", "/news/", "/wiki/", "/encyclopedia/", "/ladder/", "/shop/", "/account/", "/play"]);
});

test("the pages that left the menu stay reachable from every page", () => {
  const footer = links(render("ladder"), ".footer");
  for (const href of ["/download/", "/wiki/commands/", "/changelog/"]) assert.ok(footer.includes(href), href);
});

test("the wiki pages are listed in the column of the wiki only", () => {
  assert.ok(links(render("wiki"), ".sidebar").includes("/wiki/commands/"));
  assert.ok(!links(render("ladder"), ".sidebar").includes("/wiki/commands/"));
});

test("the banner does not push Play: on a phone it is a link of the menu", () => {
  const document = render("home");
  assert.deepEqual(links(document, ".banner"), ["/"]);
  assert.equal(document.querySelector(".menu-play a").textContent, "Jouer");
});

test("the phone menu button opens the menu", () => {
  const document = render("home");
  const menu = document.getElementById(document.querySelector(".menu-button").getAttribute("popovertarget"));
  assert.ok(menu.matches("nav.menu[popover]"));
});

test("news and changelog share tabs that say where we are", () => {
  const { document } = new JSDOM(newsTabs("changelog")).window;
  assert.deepEqual(links(document, "nav"), ["/news/", "/changelog/"]);
  assert.equal(document.querySelector("[aria-current]").textContent, "Changelog");
});

test("table cells carry the title of their column, shown on phones", async () => {
  const { window } = await open({ url: "/", html: "", scripts: ["common.js"], answers: {} });
  const table = window.Alaxar.table("x", ["Rang", "Niveau"], [["1", "200"]]);
  assert.deepEqual([...table.querySelectorAll("td")].map((cell) => cell.dataset.label), ["Rang", "Niveau"]);
});

test("small screen rules come last in the stylesheet, or later rules would undo them", async () => {
  const css = await readFile(new URL("../static/css/style.css", import.meta.url), "utf8");
  const after = css.slice(css.indexOf("/* Petits écrans"));
  assert.match(after, /^\/\* Petits écrans[^]*?\*\/\s*@media \(max-width: 860px\)/);
  assert.doesNotMatch(after, /^[.a-z]/m);
});
