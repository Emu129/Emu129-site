// Page d'un personnage (/characters/<serveur>/<nom>/) : une coquille que static/js/community.js remplit avec l'API publique
// du serveur de jeu.
import { panel } from "./layout.mjs";

/** @param kind ce que montre la page : character */
export function sheetPage(kind) {
  return panel({
    title: "Le profil",
    className: "sheet",
    meta: `<a href="/ladder/">Ladder</a>`,
    body: `<div data-sheet="${kind}">
<noscript><p class="account-message account-error">Cette page a besoin de JavaScript.</p></noscript>
<p class="encyclopedia-loading">Chargement…</p>
</div>`,
  });
}
