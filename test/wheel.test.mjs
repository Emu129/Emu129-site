import assert from "node:assert/strict";
import { test } from "node:test";

import { wheelPage } from "../src/wheel.mjs";
import { open, settle } from "./support/browser.mjs";

const PLAYER = { id: 1, username: "joueur", gameMaster: false };
const HOUR = 3600 * 1000;
const WHEEL = { prizes: [{ ogrines: 10, chance: 60 }, { ogrines: 50, chance: 39 }, { ogrines: 1000, chance: 1 }] };
const wheel = { url: "/wheel/", html: wheelPage(), scripts: ["session.js", "common.js", "ogrines.js", "wheel.js"] };
const spaces = (text) => text.replace(/[\u00a0\u202f]/g, " ");
const turn = (document) => document.querySelector("[data-turn]");

function player(state) {
  return { "/api/session": PLAYER, "/api/wheel": WHEEL, "/api/account/wheel": state,
    "/api/account/ogrines": { balance: 40, vip: {}, movements: [] } };
}

test("with a server that knows no wheel, the page says it is not open", async () => {
  const { document } = await open({ ...wheel, answers: { "/api/session": PLAYER } });
  assert.equal(document.querySelector("[data-wheel-closed]").hidden, false);
  assert.equal(document.querySelector("[data-wheel-open]").hidden, true);
});

test("a visitor sees the prizes and their odds, and is asked to sign in", async () => {
  const { document } = await open({ ...wheel, answers: { "/api/wheel": WHEEL } });
  assert.match(spaces(document.querySelector("[data-prizes]").textContent), /10.*60 %.*50.*39 %.*1 000.*1 %/s);
  assert.equal(document.querySelectorAll("[data-disc] path").length, 3);
  assert.match(turn(document).textContent, /Connecte-toi/);
  assert.equal(document.querySelectorAll("[data-turn] button").length, 0);
});

test("a spin shows the prize drawn by the server, then the time left", async () => {
  const answers = player({ waitMillis: 0 });
  const { document, requests } = await open({ ...wheel, answers });
  answers["/api/account/wheel"] = { ogrines: 50, balance: 90, waitMillis: 5 * HOUR };
  const play = turn(document).querySelector("button");
  play.click();
  play.click();
  await settle();
  assert.equal(requests.filter((request) => request === "POST /api/account/wheel").length, 1);
  assert.match(document.querySelector("[data-result]").textContent, /Tu gagnes 50/);
  assert.match(document.querySelector("[data-wallet]").textContent, /Tu as 90/);
  assert.match(turn(document).textContent, /Prochain tour dans (5 h|4 h 59 min|5 h 0 min)\./);
  const angle = Number(document.querySelector("[data-disc]").style.transform.match(/rotate\((.*)deg\)/)[1]);
  assert.ok(Math.abs((((angle + 120) % 360) + 540) % 360 - 180) < 60, `the second slice is under the pointer: ${angle}`);
});

test("once the spin is taken, only the time left is shown", async () => {
  const { document } = await open({ ...wheel, answers: player({ waitMillis: 125 * 60 * 1000 }) });
  assert.match(turn(document).textContent, /Prochain tour dans 2 h 5 min\./);
  assert.equal(turn(document).querySelector("button"), null);
});
