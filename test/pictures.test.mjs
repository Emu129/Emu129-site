import assert from "node:assert/strict";
import { test } from "node:test";

import { encyclopediaPage } from "../src/encyclopedia.mjs";
import { open } from "./support/browser.mjs";

const HAT = { id: 2411, name: "Coiffe du Bouftou", image: "items/16/41", type: "Chapeau", level: 10, weight: 15, price: 0,
  description: "", effects: [], conditions: [], set: null, usedIn: [], droppedBy: [],
  recipe: { job: "Tailleur", ingredients: [{ id: 1, name: "Objet sans dessin", image: "", quantity: 2 }] } };
const page = { url: "/encyclopedia/items/2411/", html: encyclopediaPage("items"), scripts: ["common.js", "encyclopedia.js"] };
const sources = (document) => [...document.querySelectorAll("[data-encyclopedia] img")].map((image) => image.getAttribute("src"));

test("a sheet shows the pictures of the game, and a neutral icon when there is none", async () => {
  const { document, window } = await open({ ...page, answers: { "/api/encyclopedia/items/2411": HAT } });
  assert.deepEqual(sources(document), ["/images/items/16/41.webp", "/img/no-picture.svg"]);

  const [portrait] = document.querySelectorAll("[data-encyclopedia] img");
  assert.equal(portrait.getAttribute("loading"), "lazy");
  portrait.dispatchEvent(new window.Event("error"));
  portrait.dispatchEvent(new window.Event("error"));
  assert.equal(portrait.getAttribute("src"), "/img/no-picture.svg");
});

test("a server that does not know pictures yet leaves the pages as they were", async () => {
  const old = { ...HAT, image: undefined, recipe: null };
  const { document } = await open({ ...page, answers: { "/api/encyclopedia/items/2411": old } });
  assert.deepEqual(sources(document), []);
  assert.match(document.querySelector("[data-encyclopedia]").textContent, /Chapeau/);
});
