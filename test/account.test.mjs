import assert from "node:assert/strict";
import { test } from "node:test";

import { accountPage, adminPage } from "../src/account.mjs";

test("the account page has the login form and the account view, both hidden until the API answers", () => {
  const html = accountPage();
  assert.match(html, /data-account-page/);
  assert.match(html, /<section data-view="login" hidden>/);
  assert.match(html, /<section data-view="account" hidden>/);
  for (const form of ["login", "password", "secret"]) assert.match(html, new RegExp(`data-form="${form}"`));
});

test("the admin page can create accounts and list them", () => {
  const html = adminPage();
  assert.match(html, /data-admin-page/);
  assert.match(html, /data-form="create"/);
  assert.match(html, /data-accounts/);
  assert.match(html, /<section data-view="denied" hidden>/);
});

test("the admin page manages guilds and characters", () => {
  const html = adminPage();
  assert.match(html, /data-form="guild"/);
  assert.match(html, /data-guilds/);
  assert.match(html, /data-admin-characters/);
  assert.match(html, /data-character-filter/);
  assert.match(html, /<datalist id="admin-character-names">/);
});

test("the account page has a hidden Authelia button, shown only when the server offers OpenID Connect", () => {
  const html = accountPage();
  assert.match(html, /<div class="account-oidc" data-oidc hidden>/);
  assert.match(html, /href="\/api\/oidc\/login" data-oidc-link/);
});

test("the desktop login page waits for its script, which hands a game token to the local client", async () => {
  const { desktopLoginPage } = await import("../src/account.mjs");
  const html = desktopLoginPage();
  assert.match(html, /data-desktop-login/);
  assert.match(html, /data-message/);
});
