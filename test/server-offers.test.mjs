import assert from "node:assert/strict";
import { test } from "node:test";

import { shopPage } from "../src/shop.mjs";
import { open, settle } from "./support/browser.mjs";

const PLAYER = { id: 1, username: "joueur", gameMaster: false };
const ERATZ = "/api/servers/4007/account";
const LITHINIEL = "/api/servers/643/account";

function shop(answers) {
  return { url: "/shop/", html: shopPage(), scripts: ["common.js", "session.js", "ogrines.js", "server-offers.js"], answers: {
    "/api/session": PLAYER, "/api/shop": { vip: [] }, "/api/account/ogrines": { balance: 2000, vip: {}, movements: [] },
    "/api/servers": [{ id: 4007, name: "Eratz" }, { id: 643, name: "Lithiniel" }], ...answers,
  } };
}
const card = (document, service) => document.querySelector(`[data-offer="service/${service}"]`);
const panel = (document) => document.querySelector("[data-service-form]");
const message = (document) => document.querySelector("[data-message]").textContent;
function choose(window, document, index) {
  const select = panel(document).querySelector("select");
  select.value = String(index);
  select.dispatchEvent(new window.Event("change"));
}
function submit(window, document) {
  panel(document).querySelector("form").dispatchEvent(new window.Event("submit", { cancelable: true }));
  return settle();
}

test("a service that no server sells stays unavailable", async () => {
  const { document } = await open(shop({}));
  assert.match(card(document, "slot").textContent, /Non dispo/);
});

test("a character slot is bought on the chosen server", async () => {
  const slots = { price: 1000, slots: 5, bought: 0, most: 5 };
  const { window, document, requests } = await open(shop({ [`${ERATZ}/characters/slots`]: slots,
    [`${LITHINIEL}/characters/slots`]: { ...slots, slots: 6, bought: 1 } }));
  card(document, "slot").querySelector("button").click();
  assert.match(panel(document).textContent, /5 personnages sur Eratz\. Emplacements achetés : 0 sur 5/);
  choose(window, document, 1);
  assert.match(panel(document).textContent, /6 personnages sur Lithiniel/);
  await submit(window, document);
  assert.ok(requests.includes(`POST ${LITHINIEL}/characters/slots`));
  assert.match(message(document), /un emplacement de plus sur Lithiniel/);
});

test("a refused purchase is explained in the form", async () => {
  const { window, document } = await open(shop({
    [`${ERATZ}/characters/slots`]: { price: 1000, slots: 10, bought: 5, most: 5 },
    [`POST ${ERATZ}/characters/slots`]: { error: "no_more_slots" } }));
  card(document, "slot").querySelector("button").click();
  await submit(window, document);
  assert.match(panel(document).querySelector(".account-error").textContent, /tous les emplacements/);
  assert.equal(panel(document).hidden, false);
});

test("a guild leader gives a new name to its guild", async () => {
  const { window, document, requests, bodies } = await open(shop({
    [`${ERATZ}/characters/guilds`]: { price: 1000, guilds: [{ guild: "Les Bouftous", leader: "Alpha" }] } }));
  card(document, "guild").querySelector("button").click();
  assert.match(panel(document).querySelector("option").textContent, /Les Bouftous \(Alpha, Eratz\)/);
  panel(document).querySelector("[name=newName]").value = " Les Tofus ";
  await submit(window, document);
  assert.ok(requests.includes(`POST ${ERATZ}/characters/guilds`));
  assert.deepEqual(bodies, [{ leader: "Alpha", newName: "Les Tofus" }]);
  assert.match(message(document), /La guilde Les Bouftous s'appelle Les Tofus/);
});

test("without a guild to lead, the shop says so", async () => {
  const { document } = await open(shop({ [`${ERATZ}/characters/guilds`]: { price: 1000, guilds: [] } }));
  card(document, "guild").querySelector("button").click();
  assert.match(panel(document).textContent, /Aucun de tes personnages ne mène une guilde/);
});

test("a deleted character comes back, under a new name if its own is taken", async () => {
  const deleted = { id: 12, name: "Bob", breed: 8, level: 80, until: "2027-01-30T12:00:00Z", nameTaken: true };
  const { window, document, bodies } = await open(shop({
    [`${ERATZ}/characters/deleted`]: { price: 500, characters: [deleted, { ...deleted, id: 9, name: "Zoe", nameTaken: false }] } }));
  card(document, "restore").querySelector("button").click();
  assert.match(panel(document).querySelector("option").textContent, /Bob, Iop niveau 80 \(Eratz\)/);
  assert.match(panel(document).textContent, /a pris son nom.*30\/01\/2027/);
  panel(document).querySelector("[name=newName]").value = "Carole";
  await submit(window, document);
  assert.match(message(document), /Carole est de retour/);

  card(document, "restore").querySelector("button").click();
  choose(window, document, 1);
  assert.doesNotMatch(panel(document).textContent, /a pris son nom/);
  await submit(window, document);
  assert.deepEqual(bodies, [{ id: 12, newName: "Carole" }, { id: 9, newName: "" }]);
  assert.match(message(document), /Zoe est de retour/);
});
