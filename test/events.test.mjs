import assert from "node:assert/strict";
import { test } from "node:test";

import { eventsBox, eventsPage } from "../src/events.mjs";
import { open } from "./support/browser.mjs";

const SERVERS = [{ id: 4007, name: "Eratz", type: "classic" }, { id: 643, name: "Lithiniel", type: "temporis" }];
const CHRISTMAS = {
  key: "christmas", name: "Nowel", running: true, from: "2026-12-01", until: "2027-01-06",
  monsters: [{ id: 2819, name: "Minotoboule de Nowel", image: "artworks/1254" }], items: [],
  visitors: [{ name: "Hector Nowel", area: "Port de Madrestam", x: 8, y: -5 }],
};
const HALLOWEEN = { ...CHRISTMAS, key: "halloween", name: "Halouine", running: false, from: "2027-10-20", until: "2027-11-03", visitors: [] };
const NEXT_CHRISTMAS = { ...CHRISTMAS, running: false, from: "2027-12-01", until: "2028-01-06" };

const show = async (html, eratz, lithiniel) => {
  const answers = { "/api/servers": SERVERS };
  if (eratz) answers["/api/servers/4007/events"] = eratz;
  if (lithiniel) answers["/api/servers/643/events"] = lithiniel;
  const { document } = await open({ url: "/", html, scripts: ["common.js", "events.js"], answers });
  return document.querySelector("[data-events]");
};

test("the home page gives the date of the Twelve and the event under way", async () => {
  const root = await show(eventsBox(), [CHRISTMAS, HALLOWEEN], [CHRISTMAS, HALLOWEEN]);
  const year = new Date().getFullYear() - 1370;
  assert.match(root.textContent, new RegExp(`Nous sommes le \\d+(er)? \\w+ (${year - 1}|${year}|${year + 1}) au calendrier`));
  assert.match(root.textContent, /Nowel, en cours jusqu'au 6 janvier 2027$/);
});

test("without an event under way the home page names the next one", async () => {
  const root = await show(eventsBox(), [HALLOWEEN, NEXT_CHRISTMAS], [HALLOWEEN, NEXT_CHRISTMAS]);
  assert.match(root.textContent, /Prochain événement : Halouine, du 20 octobre au 3 novembre 2027$/);
});

test("servers that differ are told apart", async () => {
  const forced = { ...HALLOWEEN, running: true, from: null, until: null };
  const root = await show(eventsBox(), [CHRISTMAS, HALLOWEEN], [forced]);
  const lines = [...root.querySelectorAll(".event-lines > li")].map((line) => line.textContent);
  assert.deepEqual(lines, ["Nowel Eratz : en cours jusqu'au 6 janvier 2027Lithiniel : n'a pas lieu",
    "Halouine Eratz : du 20 octobre au 3 novembre 2027Lithiniel : en cours"]);
});

test("the calendar tells what is found during each event", async () => {
  const root = await show(eventsPage(), [CHRISTMAS, HALLOWEEN], [CHRISTMAS, HALLOWEEN]);
  assert.equal(root.querySelectorAll(".almanax-months li").length, 12);
  assert.equal(root.querySelectorAll(".almanax-months .current").length, 1);
  assert.deepEqual([...root.querySelectorAll(".event")].map((event) => event.id), ["christmas", "halloween"]);
  assert.match(root.textContent, /Hector Nowel, Port de Madrestam \[8,-5\]/);
  assert.ok(root.querySelector('a[href="/encyclopedia/monsters/2819/"]'));
});

test("a server without a calendar leaves the date alone", async () => {
  assert.doesNotMatch((await show(eventsBox())).textContent, /événement/);
  assert.match((await show(eventsPage())).textContent, /prochaine mise à jour/);
  assert.match((await show(eventsPage(), [CHRISTMAS])).textContent, /Lithiniel ne donne pas son calendrier/);
});
