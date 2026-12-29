// Pages d'un personnage (/characters/<serveur>/<nom>/) et d'une guilde (/guilds/<serveur>/<numéro>/) : des coquilles que
// static/js/community.js remplit avec l'API publique du serveur de jeu.
import { panel } from "./layout.mjs";

/** @param kind ce que montre la page : character ou guild */
export function sheetPage(kind) {
  return panel({
    title: kind === "guild" ? "La guilde" : "Le profil",
    className: "sheet",
    meta: `<a href="/ladder/${kind === "guild" ? "?view=guilds" : ""}">Ladder</a>`,
    body: `<div data-sheet="${kind}">
<noscript><p class="account-message account-error">Cette page a besoin de JavaScript.</p></noscript>
<p class="encyclopedia-loading">Chargement…</p>
</div>`,
  });
}
