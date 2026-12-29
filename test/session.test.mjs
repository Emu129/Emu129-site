import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import vm from "node:vm";

const script = await readFile(new URL("../static/js/session.js", import.meta.url), "utf8");
const PLAYER = { id: 1, username: "admin", gameMaster: true };
const OIDC = { enabled: true, label: "Se connecter avec Authelia", silentLogin: true };

function storage(initial = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem: (key) => (values.has(key) ? values.get(key) : null),
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: (key) => values.delete(key),
  };
}

/** Un navigateur réduit à ce que session.js utilise. authelia : ce que fait le cadre caché. */
function visit({ account = null, oidc = OIDC, authelia = "refuses", local = storage(), session = storage() } = {}) {
  const browser = { account, frames: [], openFrames: 0 };
  const window = { localStorage: local, sessionStorage: session };
  const answers = { "/api/session": () => browser.account, "/api/oidc": () => oidc };
  const document = {
    createElement: () => {
      const listeners = new Set();
      return {
        setAttribute() {},
        addEventListener: (type, listener) => listeners.add(listener),
        removeEventListener: (type, listener) => listeners.delete(listener),
        remove: () => { browser.openFrames--; },
        load: () => listeners.forEach((listener) => listener()),
      };
    },
    body: {
      appendChild: (frame) => {
        browser.frames.push(frame.src);
        browser.openFrames++;
        if (authelia === "hangs") return;
        if (authelia === "accepts") browser.account = PLAYER;
        setImmediate(frame.load);
      },
    },
  };
  vm.runInNewContext(script, {
    window, document, clearTimeout,
    setTimeout: (callback) => setTimeout(callback, 20),
    fetch: async (path) => {
      const body = answers[path]();
      return { ok: body !== null, json: async () => body };
    },
  });
  browser.session = window.AlaxarSession;
  return browser;
}

test("a player with a session never goes through Authelia", async () => {
  const browser = visit({ account: PLAYER });
  assert.equal(await browser.session.ready, PLAYER);
  assert.deepEqual(browser.frames, []);
});

test("a player known to Authelia is logged in without a click", async () => {
  const browser = visit({ authelia: "accepts" });
  assert.equal(await browser.session.ready, PLAYER);
  assert.deepEqual(browser.frames, ["/api/oidc/login?silent=true"]);
  assert.equal(browser.openFrames, 0);
});

test("a refusal or an Authelia that does not answer leaves the visitor logged out", async () => {
  for (const authelia of ["refuses", "hangs"]) {
    const browser = visit({ authelia });
    assert.equal(await browser.session.ready, null);
    assert.equal(browser.frames.length, 1);
    assert.equal(browser.openFrames, 0);
  }
});

test("Authelia is asked only once per visit", async () => {
  const session = storage();
  await visit({ session }).session.ready;
  const nextPage = visit({ session });
  assert.equal(await nextPage.session.ready, null);
  assert.deepEqual(nextPage.frames, []);
});

test("a player who logged out stays logged out until the next login", async () => {
  const local = storage();
  const first = visit({ account: PLAYER, local });
  await first.session.ready;
  first.session.loggedOut();

  const later = visit({ authelia: "accepts", local });
  assert.equal(await later.session.ready, null);
  assert.deepEqual(later.frames, []);

  await visit({ account: PLAYER, local }).session.ready;
  const afterLogin = visit({ authelia: "accepts", local });
  assert.equal(await afterLogin.session.ready, PLAYER);
});

test("no hidden frame without a server that supports the silent login, nor without storage", async () => {
  const blocked = { getItem() { throw new Error("denied"); }, setItem() { throw new Error("denied"); } };
  for (const options of [{ oidc: null }, { oidc: { enabled: false } }, { oidc: { enabled: true, label: "Authelia" } },
    { session: blocked }]) {
    const browser = visit(options);
    assert.equal(await browser.session.ready, null);
    assert.deepEqual(browser.frames, []);
  }
});
