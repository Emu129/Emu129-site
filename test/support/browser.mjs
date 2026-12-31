// Joue les scripts du site dans une page simulée, avec une fausse API : { "/api/servers": [...], ... }.
import { readFile } from "node:fs/promises";
import { after } from "node:test";
import { JSDOM } from "jsdom";

// Une page qui se relit toute seule garderait les tests en vie : toutes se ferment à la fin.
const windows = [];
after(() => windows.forEach((window) => window.close()));

/**
 * @param answers réponse JSON par adresse (avec ses paramètres) ; une adresse absente répond 404, null répond 503
 * @returns la fenêtre, les adresses demandées dans l'ordre et les corps envoyés
 */
export async function open({ url, html, scripts, answers, storage = {} }) {
  const dom = new JSDOM(`<!DOCTYPE html><html><head><title>Page - Alaxar</title></head><body>${html}</body></html>`,
    { url: `https://alaxar.test${url}`, runScripts: "outside-only", pretendToBeVisual: true });
  const { window } = dom;
  windows.push(window);
  const requests = [];
  const bodies = [];
  window.fetch = async (address, options = {}) => {
    requests.push(`${options.method && options.method !== "GET" ? `${options.method} ` : ""}${address}`);
    if (options.body) bodies.push(JSON.parse(options.body));
    const known = Object.hasOwn(answers, address);
    const status = !known ? 404 : answers[address] === null ? 503 : 200;
    return { ok: status === 200, status, json: async () => (status === 200 ? answers[address] : { error: "error" }) };
  };
  window.scrollTo = () => {};
  window.Element.prototype.scrollIntoView = () => {};
  Object.entries(storage).forEach(([key, value]) => window.localStorage.setItem(key, value));
  for (const script of scripts) {
    window.eval(await readFile(new URL(`../../static/js/${script}`, import.meta.url), "utf8"));
  }
  await settle();
  return { window, document: window.document, requests, bodies };
}

/** Laisse finir les requêtes en cours (la fausse API répond tout de suite). */
export function settle() {
  return new Promise((resolve) => { setTimeout(resolve, 30); });
}
