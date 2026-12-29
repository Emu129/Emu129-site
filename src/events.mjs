// Almanax et événements : les coquilles que static/js/events.js remplit avec l'API publique des serveurs (/api/events).
import { panel } from "./layout.mjs";

const NO_SCRIPT = `<noscript><p class="account-message account-error">Cette partie a besoin de JavaScript.</p></noscript>`;

/** L'encart de l'accueil : la date du monde des Douze, et l'événement en cours ou le prochain. */
export function eventsBox() {
  return panel({
    title: "En ce moment",
    meta: `<a href="/events/">Le calendrier</a>`,
    className: "events",
    body: `<div data-events="home">${NO_SCRIPT}</div>`,
  });
}

export function eventsPage() {
  return panel({
    title: "Almanax et événements",
    className: "events",
    body: `<div data-events="calendar">${NO_SCRIPT}</div>`,
  });
}
