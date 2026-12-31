import assert from "node:assert/strict";
import { test } from "node:test";

import { accountPage, adminPage } from "../src/account.mjs";
import { shopPage } from "../src/shop.mjs";
import { open, settle } from "./support/browser.mjs";

const PLAYER = { id: 1, username: "joueur", gameMaster: false };
const DAY = 24 * 3600 * 1000;
const OFFERS = { vip: [{ id: "week", label: "1 semaine", price: 300 }, { id: "month", label: "1 mois", price: 1000 }] };
const ACCOUNT = { balance: 1250, vip: { active: false, remainingMillis: 0 }, movements: [
  { at: "2026-12-31T10:00:00Z", amount: 1550, reason: "SOMETHING_NEW", detail: "" },
  { at: "2026-12-30T10:00:00Z", amount: -300, reason: "VIP", detail: "1 semaine" }] };
const shop = { url: "/shop/", html: shopPage(), scripts: ["session.js", "common.js", "ogrines.js"] };
const card = (document, id) => document.querySelector(`[data-offer="${id}"]`);
const press = (node, label) => [...node.querySelectorAll("button")].find((button) => button.textContent === label).click();
const spaces = (text) => text.replace(/[\u00a0\u202f]/g, " ");

test("with a server that knows no ogrines, the shop stays closed", async () => {
  const { document } = await open({ ...shop, answers: { "/api/session": PLAYER } });
  assert.equal(document.querySelector("[data-shop-closed]").hidden, false);
  assert.equal(document.querySelector("[data-shop-open]").hidden, true);
  assert.equal(document.querySelectorAll("button").length, 0);
});

test("a visitor sees the prices and is asked to sign in", async () => {
  const { document } = await open({ ...shop, answers: { "/api/shop": OFFERS } });
  assert.match(spaces(card(document, "vip/month").textContent), /1 000/);
  assert.match(card(document, "vip/year").textContent, /Non dispo/);
  assert.match(document.querySelector("[data-wallet]").textContent, /Connecte-toi/);
  assert.equal(document.querySelectorAll("button").length, 0);
});

test("a player buys only after confirming, and sees the new balance", async () => {
  const answers = { "/api/session": PLAYER, "/api/shop": OFFERS, "/api/account/ogrines": ACCOUNT,
    "/api/shop/vip/week": { balance: 950, expiresAt: "2027-01-07T12:00:00Z" } };
  const { document, requests } = await open({ ...shop, answers });
  assert.match(spaces(document.querySelector("[data-wallet]").textContent), /Tu as 1 250.*pas VIP/);

  const week = card(document, "vip/week");
  press(week, "Acheter");
  press(week, "Annuler");
  press(week, "Acheter");
  assert.ok(!requests.includes("POST /api/shop/vip/week"));
  answers["/api/account/ogrines"] = { balance: 950, vip: { active: true, remainingMillis: 7 * DAY }, movements: [] };
  press(week, "Confirmer");
  await settle();
  assert.equal(requests.filter((request) => request === "POST /api/shop/vip/week").length, 1);
  assert.match(document.querySelector("[data-message]").textContent, /VIP jusqu'au 7 janvier 2027/);
  assert.match(document.querySelector("[data-wallet]").textContent, /Tu as 950.*VIP jusqu'au/);
  press(week, "Acheter");
});

test("a refused purchase says so and offers the button again", async () => {
  const { document } = await open({ ...shop, answers: { "/api/session": PLAYER, "/api/shop": OFFERS,
    "/api/account/ogrines": ACCOUNT, "/api/shop/vip/month": null } });
  const month = card(document, "vip/month");
  press(month, "Acheter");
  press(month, "Confirmer");
  await settle();
  assert.match(document.querySelector("[data-message]").className, /account-error/);
  press(month, "Acheter");
});

test("the account page shows the balance and every movement", async () => {
  const account = { account: { ...PLAYER, nickname: "Joueur" }, secretQuestion: "", characters: [] };
  const { document } = await open({ url: "/account/", html: accountPage(),
    scripts: ["session.js", "common.js", "ogrines.js", "account.js"],
    answers: { "/api/session": PLAYER, "/api/account": account, "/api/account/ogrines": ACCOUNT } });
  const section = document.querySelector("[data-ogrines]");
  assert.equal(section.hidden, false);
  assert.match(spaces(section.textContent), /Solde : 1 250.*\+1 550.*Abonnement VIP : 1 semaine.*−300/s);
});

test("the account page hides the ogrines when the server knows none", async () => {
  const account = { account: { ...PLAYER, nickname: "Joueur" }, secretQuestion: "", characters: [] };
  const { document } = await open({ url: "/account/", html: accountPage(),
    scripts: ["session.js", "common.js", "ogrines.js", "account.js"],
    answers: { "/api/session": PLAYER, "/api/account": account } });
  assert.equal(document.querySelector("[data-ogrines]").hidden, true);
  assert.equal(document.querySelector('[data-view="account"]').hidden, false);
});

test("a game master gives and withdraws ogrines, and sees who did it", async () => {
  const path = "/api/admin/accounts/7/ogrines";
  const master = { id: 1, username: "admin", gameMaster: true };
  const answers = { "/api/session": master, "/api/account": { account: master, characters: [] },
    "/api/admin/accounts": [{ id: 7, username: "bob", nickname: "Bob", characterCount: 1, gameMasterLevel: 0 }],
    [path]: { balance: 500, movements: [
      { at: "2026-12-31T10:00:00Z", amount: 800, reason: "ADMINISTRATION", detail: "Concours", author: "admin" },
      { at: "2026-12-30T10:00:00Z", amount: -300, reason: "VIP", detail: "1 semaine", author: "" }] } };
  const { document, bodies } = await open({ url: "/admin/", html: adminPage(), answers,
    scripts: ["common.js", "session.js", "ogrines.js", "admin-ogrines.js", "admin-bot-watch.js", "admin-bots.js", "account.js"] });
  press(document.querySelector("[data-accounts]"), "Ogrines");
  await settle();
  const panel = document.querySelector("[data-account-ogrines]");
  assert.equal(panel.hidden, false);
  assert.match(panel.textContent, /Ogrines de bob.*Solde : 500.*Administration : Concours.*admin.*Le joueur/s);

  for (const [label, amount] of [["Retirer", -200], ["Donner", 200]]) {
    panel.querySelector('[name="amount"]').value = "200";
    panel.querySelector('[name="motive"]').value = "Erreur";
    press(panel, label);
    await settle();
    assert.deepEqual(bodies.at(-1), { amount, motive: "Erreur" });
  }
  assert.match(document.querySelector("[data-message]").textContent, /200 ogrines données à bob/);
});
