import assert from "node:assert/strict";
import { test } from "node:test";

import { adminPage } from "../src/account.mjs";
import { open, settle } from "./support/browser.mjs";

const scripts = ["common.js", "session.js", "admin-bot-watch.js", "admin-bots.js", "account.js"];

function overview({ enabled = true, bots = [], ...settings } = {}) {
  return {
    settings: { enabled, mode: "FIXED", count: 20, percent: 200, cap: 40, hours: Array(24).fill(100),
      zones: { ASTRUB: 50 }, activities: { STROLL: 100 }, minLevel: 1, maxLevel: 60, breeds: [1, 8],
      countedOnline: false, helpPercent: 50, selling: true, buying: true, dailyPurchases: 200,
      stalls: "SHOWCASE", messagesPerHour: 60, phrases: { MAP: ["Salut !", "Yop"] }, ...settings },
    options: { zones: [{ id: "INCARNAM", label: "Incarnam" }, { id: "ASTRUB", label: "Astrub" }],
      activities: [{ id: "STROLL", label: "Flâner" }], topics: [{ id: "MAP", label: "Sur la carte" }],
      stalls: [{ id: "OFF", label: "Aucun étal" }, { id: "SHOWCASE", label: "Vitrine" }], maxBots: 300, maxPercent: 2000 },
    status: { online: bots.length, target: 20, realPlayers: 3, zones: [{ id: "ASTRUB", label: "Astrub", bots: bots.length }],
      activities: [{ id: "STROLL", label: "Flâner", bots: bots.length }], bots },
  };
}

async function visit(answers) {
  const page = await open({ url: "/admin/", html: adminPage(), scripts, answers: {
    "/api/session": { id: 1, username: "admin", gameMaster: true }, "/api/oidc": { enabled: false },
    "/api/admin/accounts": [], "/api/admin/guilds": [], "/api/admin/characters": [], ...answers,
  } });
  await settle();
  // La fausse API ne garde pas les corps envoyés : on les relève ici.
  const sent = [];
  const send = page.window.fetch;
  page.window.fetch = (address, options = {}) => {
    if (options.body) sent.push([address, JSON.parse(options.body)]);
    return send(address, options);
  };
  return { ...page, sent, bots: page.document.querySelector("[data-bots]"),
    message: () => page.document.querySelector("[data-message]").textContent };
}

test("the page tells how many bots play, where and what they do", async () => {
  const { bots } = await visit({ "/api/admin/bots": overview({
    bots: [{ name: "Grelune", breed: 8, level: 12, zone: "Astrub", activity: "Flâner", x: 4, y: -19, fighting: false }] }) });
  assert.match(bots.textContent, /Allumés : 1 bot en jeu sur 20 voulus à cette heure, pour 3 vrais joueurs\./);
  assert.match(bots.querySelector("tbody").textContent, /Grelune.*Iop.*12.*Astrub.*4,-19.*Flâner/);
  assert.equal(bots.querySelector("[data-bots-switch]").textContent, "Tout couper");
});

test("a click on a column title sorts the bots, a second one reverses them", async () => {
  const bot = (name, breed, level, zone, x, y, more) => ({ name, breed, level, zone, x, y, activity: "Flâner",
    fighting: false, pace: "Régulier", ...more });
  const known = overview({ watching: true, bots: [bot("Alyr", 5, 10, "Incarnam", 3, -14),
    bot("Élune", 8, 9, "Astrub", -3, 2, { fighting: true }), bot("Zorn", 1, 9, "Tainéla", 3, -2, { pace: "Acharné" })] });
  const { bots, document } = await visit({ "/api/admin/bots": known, "/api/admin/bots/anomalies": [],
    "/api/admin/bots/switch": {} });
  const names = () => [...bots.querySelectorAll(".bots-list tbody tr")].map((row) => row.cells[0].textContent).join(" ");
  const click = (title) => bots.querySelector(`[data-sort="${title}"]`).click();
  const arrows = () => [...bots.querySelectorAll(".bots-list [aria-sort]")]
    .map((header) => `${header.textContent} ${header.getAttribute("aria-sort")}`);

  assert.deepEqual(arrows(), ["Nom ascending"]);
  for (const [title, ascending, descending] of [
    ["Classe", "Zorn Élune Alyr", "Alyr Élune Zorn"],
    ["Niveau", "Élune Zorn Alyr", "Alyr Élune Zorn"],
    ["Zone", "Élune Alyr Zorn", "Zorn Alyr Élune"],
    ["Position", "Élune Alyr Zorn", "Zorn Alyr Élune"],
    ["Activité", "Élune Alyr Zorn", "Alyr Zorn Élune"],
    ["Rythme", "Zorn Alyr Élune", "Alyr Élune Zorn"],
    ["Nom", "Alyr Élune Zorn", "Zorn Élune Alyr"],
  ]) {
    click(title);
    assert.equal(names(), ascending, title);
    assert.deepEqual(arrows(), [`${title} ascending`]);
    click(title);
    assert.equal(names(), descending, `${title}, reversed`);
    assert.deepEqual(arrows(), [`${title} descending`]);
  }
  assert.equal(bots.querySelector('[data-sort="Journal"]'), null);

  // Couper les bots relit la liste : le tri choisi reste, et le clavier garde sa place.
  click("Niveau");
  bots.querySelector('[data-sort="Niveau"]').focus();
  known.status.bots[0].level = 1;
  bots.querySelector("[data-bots-switch]").click();
  await settle();
  assert.equal(names(), "Alyr Élune Zorn");
  assert.deepEqual(arrows(), ["Niveau ascending"]);
  assert.equal(document.activeElement.dataset.sort, "Niveau");
});

test("one button cuts them all", async () => {
  const answers = { "/api/admin/bots": overview(), "/api/admin/bots/switch": {} };
  const { bots, sent, message } = await visit(answers);
  answers["/api/admin/bots"] = overview({ enabled: false });
  bots.querySelector("[data-bots-switch]").click();
  await settle();
  assert.deepEqual(sent, [["/api/admin/bots/switch", { enabled: false }]]);
  assert.match(message(), /coupés/);
});

test("the settings are sent whole, and keep the bots on or off", async () => {
  const { bots, window, sent, message } = await visit({ "/api/admin/bots": overview({ enabled: false }) });
  const form = bots.querySelector("form");
  form.elements.mode.value = "RATIO";
  form.elements.mode.dispatchEvent(new window.Event("change"));
  assert.equal(form.elements.count.closest("label").hidden, true);
  assert.equal(form.elements.percent.closest("label").hidden, false);
  form.elements["zone.INCARNAM"].value = "30";
  form.elements.maxLevel.value = "80";
  form.elements.helpPercent.value = "20";
  form.elements.buying.checked = false;
  form.elements.dailyPurchases.value = "60";
  form.elements.messagesPerHour.value = "15";
  assert.equal(form.elements.stalls.value, "SHOWCASE");
  form.elements.stalls.value = "OFF";
  assert.equal(form.elements["phrases.MAP"].value, "Salut !\nYop");
  form.elements["phrases.MAP"].value = "Bonjour\nÀ plus";
  bots.querySelectorAll("[name=breed]")[1].checked = true;
  [...bots.querySelectorAll("button")].find((button) => button.textContent === "Le soir seulement").click();
  form.dispatchEvent(new window.Event("submit", { cancelable: true }));
  await settle();
  assert.deepEqual(sent, [["/api/admin/bots", { ...overview().settings, enabled: false, mode: "RATIO",
    zones: { INCARNAM: 30, ASTRUB: 50 }, maxLevel: 80, helpPercent: 20, buying: false, dailyPurchases: 60,
    stalls: "OFF", messagesPerHour: 15, phrases: { MAP: ["Bonjour", "À plus"] }, breeds: [1, 2, 8],
    hours: Array.from({ length: 24 }, (_, hour) => (hour >= 18 ? 100 : 0)) }]]);
  assert.match(message(), /enregistrés/);
});

test("a game server without bots says so, without an error on the page", async () => {
  const { bots, message } = await visit({});
  assert.match(bots.textContent, /ne connaît pas encore les bots/);
  assert.equal(message(), "");
  assert.equal(bots.querySelector("form"), null);
});

test("starting over with new bots asks first", async () => {
  const known = overview();
  known.status.population = 40;
  known.status.kamas = 1200;
  known.status.purchasesToday = 7;
  const { bots, requests, message } = await visit({ "/api/admin/bots": known, "/api/admin/bots/renew": {} });
  assert.match(bots.textContent, /parmi 40 habitués, qui possèdent 1.200 kamas à eux tous\. Achats du jour : 7\./);
  const button = [...bots.querySelectorAll("button")].find((candidate) => candidate.textContent === "Repartir de zéro");
  button.click();
  assert.ok(!requests.includes("POST /api/admin/bots/renew"));
  button.click();
  await settle();
  assert.ok(requests.includes("POST /api/admin/bots/renew"));
  assert.match(message(), /oubliés/);
});

function watched(settings = {}, canReport = false) {
  const known = overview({ watching: true, journalSize: 100, reporting: false, dailyReports: 5, ...settings,
    bots: [{ name: "Grelune", breed: 8, level: 12, zone: "Astrub", activity: "Flâner", x: 4, y: -19, fighting: false }] });
  Object.assign(known.options, { minJournal: 20, maxJournal: 1000, maxDailyReports: 50, canReport });
  return known;
}

const stuck = { kind: "Bot bloqué", summary: "Aucune sortie <b>ici</b>", journal: "ligne 1\nligne 2", occurrences: 3,
  firstSeen: "2026-12-31T10:00:00Z", lastSeen: "2026-12-31T11:00:00Z", ticket: "" };

test("what the bots noticed is listed, and forgotten after a question", async () => {
  const { bots, requests } = await visit({ "/api/admin/bots": watched(), "/api/admin/bots/anomalies": [stuck],
    "/api/admin/bots/anomalies/forget": {} });
  const list = bots.querySelector("[data-bots-anomalies]");
  assert.match(list.textContent, /Bot bloqué : Aucune sortie <b>ici<\/b>.*Vu 3 fois.*Pas de ticket/s);
  assert.equal(list.querySelector("pre").textContent, "ligne 1\nligne 2");
  assert.match(bots.textContent, /pas encore de jeton Jira/);
  const button = [...list.querySelectorAll("button")].find((candidate) => candidate.textContent === "Vider la liste");
  button.click();
  assert.ok(!requests.includes("POST /api/admin/bots/anomalies/forget"));
  button.click();
  await settle();
  assert.ok(requests.includes("POST /api/admin/bots/anomalies/forget"));
  assert.equal(requests.filter((request) => request === "/api/admin/bots/anomalies").length, 2, "read again");
});

test("the journal of a bot opens from the list of bots", async () => {
  const { bots } = await visit({ "/api/admin/bots": watched({}, true), "/api/admin/bots/anomalies": [],
    "/api/admin/bots/journal?name=Grelune": [
      { at: "2026-12-31T10:00:00Z", map: 7411, cell: 100, kind: "Arrivée", target: "", result: "Flâner" },
      { at: "2026-12-31T10:00:05Z", map: 7411, cell: 100, kind: "Marche", target: "vers la cellule 7", result: "en route" }] });
  assert.doesNotMatch(bots.textContent, /pas encore de jeton Jira/);
  [...bots.querySelectorAll("tbody button")].find((button) => button.textContent === "Voir").click();
  await settle();
  assert.match(bots.querySelector("[data-bots-journal]").textContent,
    /Journal de Grelune.*Marche vers la cellule 7 : en route.*Arrivée : Flâner/s);
});

test("watching and reporting are saved with the other settings", async () => {
  const { bots, window, sent } = await visit({ "/api/admin/bots": watched({ watching: false }), "/api/admin/bots/anomalies": [] });
  const form = bots.querySelector("form");
  assert.equal(bots.querySelector("tbody button"), null);
  form.elements.watching.checked = true;
  form.elements.journalSize.value = "300";
  form.elements.reporting.checked = true;
  form.elements.dailyReports.value = "2";
  form.dispatchEvent(new window.Event("submit", { cancelable: true }));
  await settle();
  const { watching, journalSize, reporting, dailyReports } = sent[0][1];
  assert.deepEqual({ watching, journalSize, reporting, dailyReports },
    { watching: true, journalSize: 300, reporting: true, dailyReports: 2 });
});

test("where new bots start and how fast they learn can be chosen", async () => {
  const known = overview({ fromStart: true, experiencePercent: 100,
    bots: [{ name: "Grelune", breed: 8, level: 12, zone: "Astrub", activity: "Flâner", x: 4, y: -19, fighting: false,
      pace: "Acharné" }] });
  Object.assign(known.options, { minExperience: 1, maxExperience: 1000 });
  known.status.levels = [{ from: 1, bots: 30 }, { from: 11, bots: 10 }];
  const { bots, window, sent } = await visit({ "/api/admin/bots": known });
  assert.match(bots.textContent, /Niveaux 1 à 10 30.*Niveaux 11 à 20 10/s);
  assert.match(bots.querySelector("tbody").textContent, /Flâner.*Acharné/);
  const form = bots.querySelector("form");
  assert.equal(form.elements.fromStart.checked, true);
  form.elements.fromStart.checked = false;
  form.elements.experiencePercent.value = "40";
  form.dispatchEvent(new window.Event("submit", { cancelable: true }));
  await settle();
  const { fromStart, experiencePercent } = sent[0][1];
  assert.deepEqual({ fromStart, experiencePercent }, { fromStart: false, experiencePercent: 40 });
});

test("a ceiling that keeps bots from learning is pointed out at once", async () => {
  const known = overview({ fromStart: true, experiencePercent: 100, minLevel: 1, maxLevel: 1 });
  Object.assign(known.options, { minExperience: 1, maxExperience: 1000 });
  const { bots, window } = await visit({ "/api/admin/bots": known });
  const form = bots.querySelector("form");
  const warning = bots.querySelector("[data-bots-stuck]");
  assert.match(form.elements.maxLevel.closest("label").textContent, /cessent de monter/);
  assert.equal(warning.hidden, false);
  assert.match(warning.textContent, /aucune expérience/);
  form.elements.maxLevel.value = "200";
  form.elements.maxLevel.dispatchEvent(new window.Event("input", { bubbles: true }));
  assert.equal(warning.hidden, true);
});

test("bots may be given gear and sent to the tower of the season", async () => {
  const known = overview({ fromStart: true, experiencePercent: 100, geared: false, towerPercent: 25 });
  Object.assign(known.options, { minExperience: 1, maxExperience: 1000, tower: "Tour des défis" });
  const { bots, window, sent } = await visit({ "/api/admin/bots": known });
  const form = bots.querySelector("form");
  assert.match(bots.textContent, /ils arrivent sans rien/);
  assert.match(bots.textContent, /Tour des défis/);
  assert.equal(form.elements.geared.checked, false);
  form.elements.geared.checked = true;
  form.elements.towerPercent.value = "40";
  form.dispatchEvent(new window.Event("submit", { cancelable: true }));
  await settle();
  assert.equal(sent[0][1].geared, true);
  assert.equal(sent[0][1].towerPercent, 40);
});

test("a server without a tower does not offer it", async () => {
  const known = overview({ geared: false, towerPercent: 25 });
  known.options.tower = "";
  const { bots, window, sent } = await visit({ "/api/admin/bots": known });
  const form = bots.querySelector("form");
  assert.equal(form.elements.towerPercent, undefined);
  form.dispatchEvent(new window.Event("submit", { cancelable: true }));
  await settle();
  assert.equal("towerPercent" in sent[0][1], false);
});

test("an older game server shows nothing about their progress", async () => {
  const { bots } = await visit({ "/api/admin/bots": overview() });
  assert.equal(bots.querySelector("form").elements.fromStart, undefined);
  assert.doesNotMatch(bots.textContent, /Rythme|Par niveau/);
});

test("bots can be asked to fight in bands", async () => {
  const { bots, window, sent } = await visit({ "/api/admin/bots": overview({ groupPercent: 60 }) });
  const form = bots.querySelector("form");
  assert.match(bots.textContent, /Si le joueur demande de l'aide/);
  form.elements.groupPercent.value = "10";
  form.dispatchEvent(new window.Event("submit", { cancelable: true }));
  await settle();
  assert.equal(sent[0][1].groupPercent, 10);
});

test("the number of bots a player may call is adjustable", async () => {
  const { bots, window, sent } = await visit({ "/api/admin/bots": overview({ followers: 3 }) });
  const form = bots.querySelector("form");
  assert.match(bots.textContent, /Suivre un joueur/);
  form.elements.followers.value = "5";
  form.dispatchEvent(new window.Event("submit", { cancelable: true }));
  await settle();
  assert.equal(sent[0][1].followers, 5);
});
