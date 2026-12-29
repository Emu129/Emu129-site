import assert from "node:assert/strict";
import { test } from "node:test";

import { encyclopediaPage } from "../src/encyclopedia.mjs";
import { open } from "./support/browser.mjs";

const monster = (id, name) => ({ id, name, image: `artworks/${id}`, minLevel: 1, maxLevel: 40 });
const DUNGEON = {
  id: 6, name: "Donjon Bouftou", level: 30, freeOrder: false, key: { id: 1568, name: "Clef", image: "items/84/1" },
  keyRecipe: { job: "Bricoleur", ingredients: [{ id: 5, name: "Laine", image: "", quantity: 3 }] },
  entrance: { x: 4, y: -7, area: "Le berceau" }, bosses: [monster(147, "Bouftou Royal")],
  rooms: [[monster(134, "Boufton")], [monster(147, "Bouftou Royal"), monster(134, "Boufton")]],
  drops: [{ itemId: 9, itemName: "Corne", itemImage: "", monsterId: 147, monsterName: "Bouftou Royal", percent: 5, threshold: 0, maxPerFight: 0 }],
};
const page = { html: encyclopediaPage("dungeons"), scripts: ["common.js", "encyclopedia.js"] };
const sheet = async (dungeon) => {
  const { document } = await open({ ...page, url: "/encyclopedia/dungeons/6/", answers: { "/api/encyclopedia/dungeons/6": dungeon } });
  return document.querySelector("[data-encyclopedia]");
};

test("dungeons are listed with their bosses", async () => {
  const { document } = await open({ ...page, url: "/encyclopedia/dungeons/", answers: { "/api/encyclopedia/filters": {},
    "/api/encyclopedia/dungeons": { results: [{ id: 6, name: "Donjon Bouftou", level: 30, bosses: DUNGEON.bosses },
      { id: 37, name: "Donjon des Squelettes", level: 0, bosses: [] }], page: 1, pageCount: 1, total: 2 } } });
  assert.match(document.querySelector("tbody").textContent, /Donjon BouftouBouftou Royal30.*Squelettesaucunnon précisé/s);
});

test("a dungeon sheet gives the way in, the rooms in order and what the boss leaves", async () => {
  const root = await sheet(DUNGEON);
  assert.match(root.textContent, /Le berceau \[4,-7\].*Clef.*Bricoleur.*3 × Laine/s);
  const rooms = [...root.querySelectorAll(".encyclopedia-rooms tbody tr")].map((row) => row.textContent);
  assert.deepEqual(rooms, ["1Boufton", "2Bouftou RoyalBoufton"]);
  assert.match(root.textContent, /Butin du boss.*Corne.*5 %/s);
});

test("a maze and a free entrance are said as such", async () => {
  const root = await sheet({ ...DUNGEON, freeOrder: true, key: null, keyRecipe: null, entrance: { x: 0, y: 0, area: "Amakna" } });
  assert.match(root.textContent, /Amakna.*l'entrée est libre.*pas d'ordre fixe.*Avant le bossBoufton.*La dernièreBouftou Royal/s);
  assert.doesNotMatch(root.textContent, /\[0,0\]|Fabriquer/);
});

test("a server without dungeon sheets says so", async () => {
  const { document } = await open({ ...page, url: "/encyclopedia/dungeons/", answers: { "/api/encyclopedia/filters": {} } });
  assert.match(document.querySelector("[data-encyclopedia]").textContent, /prochaine mise à jour/);
});
