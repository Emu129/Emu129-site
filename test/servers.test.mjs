import assert from "node:assert/strict";
import { test } from "node:test";

import { accountPage, adminPage } from "../src/account.mjs";
import { encyclopediaPage } from "../src/encyclopedia.mjs";
import { open, settle } from "./support/browser.mjs";

const SERVERS = [{ id: 4007, name: "Eratz", description: "" }, { id: 643, name: "Lithiniel", description: "" }];
const GOBBALL = { name: "Bouftou", family: "Bouftous", minKamas: 0, maxKamas: 0, grades: [], drops: [], areas: [] };
const encyclopedia = { html: encyclopediaPage("monsters"), scripts: ["common.js", "encyclopedia.js"] };

test("with one server, the encyclopedia keeps its addresses and offers no choice", async () => {
  for (const servers of [{}, { "/api/servers": [SERVERS[0]] }]) {
    const { document, requests } = await open({ ...encyclopedia, url: "/encyclopedia/monsters/101/",
      answers: { ...servers, "/api/encyclopedia/monsters/101": GOBBALL } });
    assert.equal(document.querySelector("h1").textContent, "Bouftou");
    assert.equal(document.querySelector(".server-picker"), null);
    assert.ok(requests.includes("/api/encyclopedia/monsters/101"));
  }
});

test("with two servers, the encyclopedia reads the chosen one and remembers it", async () => {
  const { window, document, requests } = await open({ ...encyclopedia, url: "/encyclopedia/monsters/101/", answers: {
    "/api/servers": SERVERS,
    "/api/servers/4007/encyclopedia/monsters/101": GOBBALL,
    "/api/servers/643/encyclopedia/monsters/101": GOBBALL,
  } });
  assert.equal(requests.at(-1), "/api/servers/4007/encyclopedia/monsters/101");
  const [eratz, lithiniel] = document.querySelectorAll(".server-picker button");
  assert.equal(eratz.getAttribute("aria-pressed"), "true");

  lithiniel.click();
  await settle();
  assert.equal(requests.at(-1), "/api/servers/643/encyclopedia/monsters/101");
  assert.equal(window.location.search, "?server=643");
  assert.equal(window.localStorage.getItem("alaxar.server"), "643");
  assert.equal(document.querySelectorAll(".server-picker").length, 1);
});

test("the server of the address wins over the remembered one, and an unknown one is ignored", async () => {
  const { window } = await open({ url: "/", html: "", scripts: ["common.js"], answers: {} });
  const { choose } = window.Alaxar;
  assert.equal(choose(SERVERS, "?server=4007", 643).name, "Eratz");
  assert.equal(choose(SERVERS, "", 643).name, "Lithiniel");
  assert.equal(choose(SERVERS, "?server=9", 0).name, "Eratz");
  assert.equal(choose([], "?server=9", 643), null);
});

test("the account page says where each character lives, only when there are several servers", async () => {
  const account = { account: { username: "test", nickname: "Test", gameMaster: false }, secretQuestion: "",
    characters: [{ server: 643, name: "Lointain", breed: 8, level: 12 }] };
  const page = { url: "/account/", html: accountPage(), scripts: ["session.js", "common.js", "ogrines.js", "account.js"] };

  const several = await open({ ...page, answers: { "/api/servers": SERVERS, "/api/account": account } });
  assert.match(several.document.querySelector("[data-characters] tbody").textContent, /Lointain.*Iop.*12.*Lithiniel/);
  assert.equal(several.document.querySelector("[data-server-column]").hidden, false);

  const only = await open({ ...page, answers: { "/api/account": account } });
  assert.equal(only.document.querySelector("[data-server-column]").hidden, true);
  assert.equal(only.document.querySelectorAll("[data-characters] tbody td:not([hidden])").length, 3);
});

test("the administration changes the guilds and characters of the chosen server, and empties them when it is down", async () => {
  const character = { id: 7, name: "Lointain", username: "test", breed: 8, level: 12, alignment: 0, grade: 0 };
  const { document, requests } = await open({ url: "/admin/", html: adminPage(), scripts: ["session.js", "common.js", "admin-bot-watch.js", "admin-bots.js", "ogrines.js", "account.js"],
    answers: {
      "/api/servers": SERVERS, "/api/session": { id: 1, gameMaster: true }, "/api/admin/accounts": [],
      "/api/servers/4007/admin/guilds": [], "/api/servers/4007/admin/characters": [character],
      "/api/servers/643/admin/guilds": null, "/api/servers/643/admin/characters": null,
    } });
  const rows = () => document.querySelectorAll("[data-admin-characters] tbody tr");
  assert.equal(rows().length, 1);
  rows()[0].querySelector("button").click();
  await settle();
  assert.ok(requests.includes("POST /api/servers/4007/admin/characters/7/level"));

  document.querySelectorAll(".server-picker button")[1].click();
  await settle();
  assert.equal(rows().length, 0);
});
