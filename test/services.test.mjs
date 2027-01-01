import assert from "node:assert/strict";
import { test } from "node:test";

import { shopPage } from "../src/shop.mjs";
import { open, settle } from "./support/browser.mjs";

const PLAYER = { id: 1, username: "joueur", gameMaster: false };
const ERATZ = "/api/servers/4007/account/characters";
const LITHINIEL = "/api/servers/643/account/characters";
const PRICES = { name: 500, colors: 300, "new-life": 1000, breed: 2000 };

function shop() {
  return { url: "/shop/", html: shopPage(), scripts: ["common.js", "session.js", "ogrines.js", "character-preview.js", "color-picker.js", "services.js"], answers: {
    "/api/session": PLAYER, "/api/shop": { vip: [] }, "/api/account/ogrines": { balance: 2000, vip: {}, movements: [] },
    "/api/servers": [{ id: 4007, name: "Eratz" }, { id: 643, name: "Lithiniel" }],
    [`${ERATZ}/services`]: { prices: PRICES, characters: [{ name: "Bob", breed: 8, gender: 0, colors: [-1, 255, -1] }] },
    [`${LITHINIEL}/services`]: { prices: PRICES, characters: [{ name: "Zoe", breed: 7, gender: 1, colors: [-1, -1, -1] }] },
  } };
}
const card = (document, service) => document.querySelector(`[data-offer="service/${service}"]`);
const form = (document) => document.querySelector("[data-service-form]");
const codes = (document) => [...form(document).querySelectorAll(".picker-code")];
function type(window, input, text, event = "input") {
  input.value = text;
  input.dispatchEvent(new window.Event(event, { bubbles: true }));
}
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
  type(window, codes(document)[0], "#ff0000");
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

test("a colour is given by its hexadecimal code, pasted with or without #", async () => {
  const { window, document, bodies } = await open(shop());
  card(document, "colors").querySelector("button").click();
  const [first, second, third] = codes(document);
  type(window, first, " FF2BD4 ");
  type(window, second, "#0f8", "change");
  assert.equal(second.value, "#00FF88");
  type(window, third, "#12345");
  assert.equal(third.checkValidity(), false);
  type(window, third, "#123456");
  assert.equal(third.checkValidity(), true);
  await submit(window, document);
  assert.deepEqual(bodies.at(-1).colors, [0xff2bd4, 0x00ff88, 0x123456]);
});

test("Enter in a code applies it without paying", async () => {
  const { window, document } = await open(shop());
  card(document, "colors").querySelector("button").click();
  const [first] = codes(document);
  first.value = "abc";
  const enter = new window.KeyboardEvent("keydown", { key: "Enter", cancelable: true });
  first.dispatchEvent(enter);
  assert.equal(enter.defaultPrevented, true);
  assert.equal(first.value, "#AABBCC");
});

test("the palette changes the chosen colour, and the class colour can be taken back", async () => {
  const { window, document, bodies } = await open(shop());
  card(document, "colors").querySelector("button").click();
  form(document).querySelectorAll(".picker-swatch")[1].click();
  const hue = form(document).querySelector(".picker-hue");
  assert.equal(hue.value, "240");
  type(window, hue, "120");
  assert.equal(codes(document)[1].value, "#00FF00");
  const own = form(document).querySelectorAll(".picker-row [type=checkbox]");
  assert.deepEqual([...own].map((box) => box.checked), [true, false, true]);
  own[1].click();
  assert.equal(codes(document)[1].value, "#FE7E00");
  await submit(window, document);
  assert.deepEqual(bodies.at(-1).colors, [-1, -1, -1]);
});

test("the preview wears the public equipment and follows the colours", async () => {
  const page = shop();
  page.answers["/api/servers/4007/characters/Bob"] = { equipment: [{ position: 6, image: "items/16/41" }, { position: 2, image: "items/9/8" }] };
  const { window, document } = await open(page);
  card(document, "new-life").querySelector("button").click();
  const calls = [];
  const player = document.createElement("div");
  player.ruffle = () => ({ load: async () => {}, callExternalInterface: (...call) => calls.push(call) });
  window.RufflePlayer.newest = () => ({ createPlayer: () => player });
  document.querySelector('script[src="/ruffle/ruffle.js"]').dispatchEvent(new window.Event("load"));
  await settle();
  window.AlaxarPreview.onReady();
  // Nouvelle vie : Bob devient une femme (81) ; sa tête a la deuxième couleur, son corps la troisième
  assert.deepEqual(calls, [["paint", -1, 255, -1, 255, 0xfbf4ce, 0xf40b0b], ["show", "81", ",16/41,,,"]]);
  type(window, codes(document)[2], "#000001");
  assert.deepEqual(calls.at(-1), ["paint", -1, 255, 1, 255, 1, 0xf40b0b]);
});

test("colours can still be changed when the preview cannot be shown", async () => {
  const { window, document, requests } = await open(shop());
  card(document, "colors").querySelector("button").click();
  document.querySelector('script[src="/ruffle/ruffle.js"]').dispatchEvent(new window.Event("error"));
  await settle();
  assert.match(form(document).querySelector(".preview-note").textContent, /ne peut pas s'afficher/);
  await submit(window, document);
  assert.ok(requests.includes(`POST ${ERATZ}/Bob/services/colors`));
});
