import assert from "node:assert/strict";
import { test } from "node:test";

import { shopPage } from "../src/shop.mjs";
import { open, settle } from "./support/browser.mjs";

const PLAYER = { id: 1, username: "joueur", gameMaster: false };
const ERATZ = "/api/servers/4007/account/characters";
const LITHINIEL = "/api/servers/643/account/characters";
const PRICES = { name: 500, colors: 300, "new-life": 1000, breed: 2000 };

function shop() {
  return { url: "/shop/", html: shopPage(), scripts: ["common.js", "session.js", "ogrines.js", "services.js"], answers: {
    "/api/session": PLAYER, "/api/shop": { vip: [] }, "/api/account/ogrines": { balance: 2000, vip: {}, movements: [] },
    "/api/servers": [{ id: 4007, name: "Eratz" }, { id: 643, name: "Lithiniel" }],
    [`${ERATZ}/services`]: { prices: PRICES, characters: [{ name: "Bob", breed: 8, gender: 0, colors: [-1, 255, -1] }] },
    [`${LITHINIEL}/services`]: { prices: PRICES, characters: [{ name: "Zoe", breed: 7, gender: 1, colors: [-1, -1, -1] }] },
  } };
}
const card = (document, service) => document.querySelector(`[data-offer="service/${service}"]`);
const form = (document) => document.querySelector("[data-service-form]");
function submit(window, document) {
  form(document).querySelector("form").dispatchEvent(new window.Event("submit", { cancelable: true }));
  return settle();
}

test("only the services that a server sells can be chosen", async () => {
  const { document } = await open(shop());
  assert.ok(card(document, "name").querySelector("button"));
  assert.match(card(document, "gender").textContent, /Non dispo/);
});

test("a new life sends the name and the colours to the server of the character", async () => {
  const page = shop();
  page.answers[`${LITHINIEL}/Zoe/services/new-life`] = { name: "Lea", balance: 1000 };
  const { window, document, requests, bodies } = await open(page);
  card(document, "new-life").querySelector("button").click();
  const select = form(document).querySelector("select");
  assert.deepEqual([...select.options].map((option) => option.textContent), ["Bob (Eratz)", "Zoe (Lithiniel)"]);
  assert.match(form(document).textContent, /deviendra une femme/);
  select.value = "1";
  select.dispatchEvent(new window.Event("change"));
  assert.match(form(document).textContent, /deviendra un homme/);
  form(document).querySelector('[name="newName"]').value = "lea";
  const red = form(document).querySelector('[type="color"]');
  red.value = "#ff0000";
  red.dispatchEvent(new window.Event("input"));
  await submit(window, document);
  assert.ok(requests.includes(`POST ${LITHINIEL}/Zoe/services/new-life`));
  assert.deepEqual(bodies.at(-1), { newName: "lea", colors: [0xff0000, -1, -1] });
  assert.equal(form(document).hidden, true);
  assert.match(document.querySelector("[data-message]").textContent, /Lea est prêt/);
});

test("the colours of the character are kept unless they are changed", async () => {
  const { window, document, bodies } = await open(shop());
  card(document, "colors").querySelector("button").click();
  await submit(window, document);
  assert.deepEqual(bodies.at(-1), { newName: null, colors: [-1, 255, -1] });
  assert.match(form(document).querySelector(".account-error").textContent, /./);
  assert.equal(form(document).hidden, false);
});

test("another class is chosen among the eleven others", async () => {
  const page = shop();
  page.answers[`${ERATZ}/Bob/services/breed`] = { name: "Bob", balance: 0 };
  const { window, document, bodies } = await open(page);
  card(document, "breed").querySelector("button").click();
  const breed = form(document).querySelector('[name="breed"]');
  assert.equal(breed.options.length, 11);
  assert.ok(![...breed.options].some((option) => option.textContent === "Iop"));
  breed.value = "9";
  await submit(window, document);
  assert.deepEqual(bodies.at(-1), { newName: null, colors: null, breed: 9 });
  assert.match(document.querySelector("[data-message]").textContent, /Bob est prêt/);
});
