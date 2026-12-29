import assert from "node:assert/strict";
import { test } from "node:test";

import { serverStatus } from "../src/layout.mjs";
import { open } from "./support/browser.mjs";

const SERVERS = [{ id: 4007, name: "Eratz", type: "classic" }, { id: 643, name: "Lithiniel", type: "temporis" }];
const page = { url: "/", html: serverStatus() + serverStatus(), scripts: ["common.js", "servers.js"] };
const entries = (document) => [...document.querySelector("[data-server-status]").children]
  .map((item) => `${item.className}: ${item.textContent}`);
/** Ferme la page : sinon son rafraîchissement régulier retiendrait les tests. */
const visit = async (t, answers) => {
  const opened = await open({ ...page, answers });
  t.after(() => opened.window.close());
  return opened.document;
};

test("each server says whether it is online and how many play, without disturbing the other", async (t) => {
  const document = await visit(t, { "/api/servers": SERVERS,
    "/api/servers/4007/status": { players: 3 }, "/api/servers/643/status": null });
  assert.deepEqual(entries(document), ["online: Eratz 3 joueurs en ligne", "offline: Lithiniel hors ligne"]);
  assert.equal(document.querySelectorAll("[data-server-status]")[1].children.length, 2);
});

test("an older server is online without a count, and no answer at all is offline", async (t) => {
  const older = await visit(t, { "/api/servers": [SERVERS[0]] });
  assert.deepEqual(entries(older), ["online: Eratz en ligne"]);
  const nothing = await visit(t, { "/api/servers": null });
  assert.deepEqual(entries(nothing), ["offline: Serveurs de jeu hors ligne"]);
});
