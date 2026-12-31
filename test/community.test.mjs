import assert from "node:assert/strict";
import { test } from "node:test";

import { accountPage } from "../src/account.mjs";
import { sheetPage } from "../src/community.mjs";
import { ladderPage } from "../src/ladder.mjs";
import { open, settle } from "./support/browser.mjs";

const SERVERS = [{ id: 4007, name: "Eratz", type: "classic" }, { id: 643, name: "Lithiniel", type: "temporis" }];
const PROFILE = {
  character: { name: "Dame-Rose", breed: 8, gender: 1, level: 120, guild: { id: 3, name: "Les Forts" }, profile: true },
  experience: 123456, colors: [255, -1, 0],
  equipment: [{ position: 6, id: 42, name: "Coiffe", level: 20, image: "items/16/1" }],
  jobs: [{ id: 24, name: "Mineur", level: 60 }],
  points: 35, achievements: 2, achievementCount: 500, lastAchievements: [{ name: "Premier", points: 10, day: "2026-12-25" }],
};
const character = { html: sheetPage("character"), scripts: ["common.js", "community.js"] };
const text = (document) => document.querySelector("[data-sheet]").textContent;

test("a profile is read on the server of its address, whatever server was chosen before", async () => {
  const { document } = await open({ ...character, url: "/characters/643/Dame-Rose/", storage: { "alaxar.server": "4007" },
    answers: { "/api/servers": SERVERS, "/api/servers/643/characters/Dame-Rose": PROFILE } });
  assert.match(text(document), /Dame-Rose.*Lithiniel.*Iop.*120.*Les Forts.*Coiffe.*Mineur.*35 points.*25\/12\/2026/s);
  assert.equal(document.querySelector(".tiles a").getAttribute("href"), "/encyclopedia/items/42/");
  assert.equal(document.querySelectorAll(".swatch").length, 2);
  assert.equal(document.querySelector(".swatch").style.backgroundColor, "rgb(0, 0, 255)");
  assert.equal(document.title, "Dame-Rose - Alaxar");
});

test("a hidden or unknown profile, an unknown server and a stopped one are said", async () => {
  const hidden = await open({ ...character, url: "/characters/4007/Cachee/", answers: { "/api/servers": SERVERS } });
  assert.match(text(hidden.document), /Aucun profil public/);
  const elsewhere = await open({ ...character, url: "/characters/1/Dame-Rose/", answers: { "/api/servers": SERVERS } });
  assert.match(text(elsewhere.document), /Aucun profil public/);
  assert.deepEqual(elsewhere.requests, ["/api/servers"]);
  const stopped = await open({ ...character, url: "/characters/4007/Dame-Rose/",
    answers: { "/api/servers": SERVERS, "/api/servers/4007/characters/Dame-Rose": null } });
  assert.match(text(stopped.document), /ne répond pas/);
});

test("the ladder links to the profiles that are not hidden", async () => {
  const entry = (rank, name, profile) => ({ rank, character: { ...PROFILE.character, name, profile }, experience: 1 });
  const { document } = await open({ url: "/ladder/", html: ladderPage(), scripts: ["common.js", "ladder.js"], answers: {
    "/api/servers": SERVERS, "/api/servers/4007/ladder/characters?breed=0&page=1":
      { results: [entry(1, "Dame-Rose", true), entry(2, "Cachee", false)], page: 1, pageCount: 1, total: 2 } } });
  const links = [...document.querySelectorAll("tbody a")].map((link) => link.getAttribute("href"));
  assert.deepEqual(links, ["/characters/4007/Dame-Rose/", "/guilds/4007/3/", "/guilds/4007/3/"]);
  assert.match(document.querySelector("tbody").textContent, /Cachee/);
});

test("the account page hides and shows the profile of each character on its own server", async () => {
  const account = { account: { username: "test", nickname: "Test", gameMaster: false }, secretQuestion: "",
    characters: [{ server: 4007, name: "Dame-Rose", breed: 8, level: 120 }, { server: 643, name: "Autre", breed: 1, level: 5 }] };
  const page = { url: "/account/", html: accountPage(), scripts: ["session.js", "common.js", "ogrines.js", "account.js"] };
  const path = "/api/servers/4007/account/characters";
  const { document, requests } = await open({ ...page, answers: { "/api/servers": SERVERS, "/api/account": account,
    [path]: [{ name: "Dame-Rose", hidden: false }], "/api/servers/643/account/characters": null, [`${path}/Dame-Rose`]: {} } });
  assert.equal(document.querySelector("[data-profile-column]").hidden, false);
  const cell = document.querySelector('[data-profile="4007/Dame-Rose"]');
  assert.equal(cell.querySelector("a").getAttribute("href"), "/characters/4007/Dame-Rose/");
  cell.querySelector("button").click();
  await settle();
  assert.equal(requests.at(-1), `PUT ${path}/Dame-Rose`);
  assert.match(cell.textContent, /Masqué Montrer|Masqué\s+Montrer/);
  assert.equal(cell.querySelector("a"), null);

  const older = await open({ ...page, answers: { "/api/servers": SERVERS, "/api/account": account } });
  assert.equal(older.document.querySelector("[data-profile-column]").hidden, true);
});

const member = (name, rank, profile = true) => ({ rank, character: { name, breed: 8, gender: 0, level: 90, guild: { id: 3, name: "Les Forts" }, profile } });
const GUILD = {
  id: 3, name: "Les Forts", emblem: { background: 3, backgroundColor: 0x112233, symbol: 4, symbolColor: 0xff }, level: 12,
  experience: 4500, members: [member("Meneuse", 1), member("Discret", 0, false)],
};
const guildPage = async (answers) => {
  const { document, window } = await open({ url: "/guilds/4007/3/", html: sheetPage("guild"), scripts: ["common.js", "community.js"],
    answers: { "/api/servers": [{ id: 4007, name: "Eratz", type: "classic" }], ...answers } });
  return { root: document.querySelector("[data-sheet]"), window };
};

test("a guild sheet shows the emblem and the members, with a link to those who show their page", async () => {
  const { root } = await guildPage({ "/api/guilds/3": GUILD });
  assert.match(root.textContent, /Les Forts.*Niveau 12.*Membres 2.*Meneur Meneuse/s);
  const rows = [...root.querySelectorAll("tbody tr")].map((row) => [...row.cells].map((cell) => cell.textContent));
  assert.deepEqual(rows, [["Meneuse", "Meneur", "Iop", "90"], ["Discret", "À l'essai", "Iop", "90"]]);
  assert.deepEqual([...root.querySelectorAll("tbody a")].map((link) => link.getAttribute("href")), ["/characters/4007/Meneuse/"]);
  const back = root.querySelector(".emblem-back");
  assert.equal(back.style.backgroundColor, "rgb(17, 34, 51)");
  assert.match(back.style.getPropertyValue("--shape"), /\/images\/emblems\/back\/3\.webp/);
});

test("a guild that is gone is said to be missing", async () => {
  const { root } = await guildPage({});
  assert.match(root.textContent, /Guilde introuvable/);
});
