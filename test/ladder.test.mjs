import assert from "node:assert/strict";
import { test } from "node:test";

import { ladderPage } from "../src/ladder.mjs";
import { open, settle } from "./support/browser.mjs";

const page = { html: ladderPage(), scripts: ["common.js", "ladder.js"] };
const who = (name, guild = null) => ({ name, breed: 8, gender: 1, level: 200, guild });
const list = (results, pageCount = 1) => ({ results, page: 1, pageCount, total: results.length });
const text = (document) => document.querySelector("[data-ladder]").textContent;

test("the ladder ranks characters and filters them by class", async () => {
  const { document, window, requests } = await open({ ...page, url: "/ladder/", answers: {
    "/api/ladder/characters?breed=0&page=1": list([{ rank: 1, character: who("Grande", { id: 3, name: "Les Forts" }), experience: 7407232000 }], 2),
    "/api/ladder/characters?breed=8&page=1": list([{ rank: 1, character: who("Autre"), experience: 5 }]),
  } });
  assert.match(text(document), /1Grande.*Les Forts.*Iop.*200.*7.407.232.000/s);
  assert.equal(document.querySelector("tbody img").getAttribute("src"), "/images/faces/81.webp");
  assert.equal(document.querySelectorAll(".encyclopedia-pager button").length, 3);

  const breed = document.querySelector("select");
  breed.value = "8";
  breed.dispatchEvent(new window.Event("change"));
  await settle();
  assert.equal(requests.at(-1), "/api/ladder/characters?breed=8&page=1");
  assert.equal(window.location.search, "?breed=8");
  assert.match(text(document), /Autre/);
});

test("each tab has its ranking, and jobs open on the most practised one", async () => {
  const { document, window } = await open({ ...page, url: "/ladder/?view=guilds", answers: {
    "/api/ladder/guilds?page=1": list([{ rank: 1, id: 3, name: "Les Forts", emblem: { background: 1, backgroundColor: 255, symbol: 2, symbolColor: 0 }, level: 12, experience: 9, members: 4 }]),
    "/api/ladder/jobs": [{ id: 2, name: "Bûcheron", practitioners: 1 }, { id: 24, name: "Mineur", practitioners: 6 }],
    "/api/ladder/jobs/24?page=1": list([{ rank: 1, character: who("Piocheuse"), level: 100, experience: 581687 }]),
    "/api/ladder/achievements?page=1": list([]),
  } });
  assert.match(text(document), /Les Forts/);
  document.querySelector("[data-view=jobs]").click();
  await settle();
  assert.match(text(document), /Piocheuse/);
  assert.equal(window.location.search, "?view=jobs&job=24");
  document.querySelector("[data-view=achievements]").click();
  await settle();
  assert.match(text(document), /Personne pour l'instant/);
});

test("a stopped or older game server is said, without an error", async () => {
  const stopped = await open({ ...page, url: "/ladder/", answers: { "/api/ladder/characters?breed=0&page=1": null } });
  assert.match(text(stopped.document), /ne répond pas/);
  const older = await open({ ...page, url: "/ladder/?view=jobs", answers: {} });
  assert.match(text(older.document), /ne répond pas/);
});
