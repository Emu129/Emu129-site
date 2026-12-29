// Ladder : la coquille que static/js/ladder.js remplit avec l'API publique du serveur (/api/ladder/).
import { panel } from "./layout.mjs";

/** Les classements, dans l'ordre des onglets ; le premier est celui de /ladder/. */
export const VIEWS = [
  { key: "characters", label: "Personnages" },
  { key: "guilds", label: "Guildes" },
  { key: "jobs", label: "Métiers" },
  { key: "achievements", label: "Succès" },
];

export function ladderPage() {
  const tabs = VIEWS.map((view, index) => `<a href="/ladder/${index ? `?view=${view.key}` : ""}" data-view="${view.key}">`
    + `${view.label}</a>`).join("");
  return panel({
    title: "Le ladder",
    className: "ladder",
    body: `<nav class="encyclopedia-tabs" aria-label="Classements">${tabs}</nav>
<div data-ladder>
<noscript><p class="account-message account-error">Cette page a besoin de JavaScript.</p></noscript>
<p class="encyclopedia-loading">Chargement…</p>
</div>
<p class="small">Mis à jour toutes les cinq minutes. Les maîtres du jeu n'y figurent pas.</p>`,
  });
}
