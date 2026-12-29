// Encyclopédie : bestiaire, objets, panoplies et donjons du serveur. La page est une coquille statique que
// static/js/encyclopedia.js remplit avec l'API publique du serveur Emu129 (/api/encyclopedia/, relayée par nginx).
// Le site lui-même ne contient aucune donnée du jeu.
import { panel } from "./layout.mjs";

/** Les rubriques, dans l'ordre des onglets. L'adresse de chaque fiche est /encyclopedia/<rubrique>/<numéro>/. */
export const SECTIONS = [
  { key: "monsters", label: "Bestiaire", title: "Le bestiaire", description: "Tous les monstres du monde des Douze : niveaux, points de vie, résistances, butin et zones." },
  { key: "items", label: "Objets", title: "Les objets", description: "Équipements, armes, ressources et consommables : effets, conditions, recettes et monstres qui les laissent." },
  { key: "sets", label: "Panoplies", title: "Les panoplies", description: "Les panoplies et leurs bonus selon le nombre d'objets portés." },
  { key: "dungeons", label: "Donjons", title: "Les donjons", description: "Les donjons du plus facile au plus dur : clef, entrée, salles, monstres, boss et son butin." },
];

function tabs(active) {
  return `<nav class="encyclopedia-tabs" aria-label="Rubriques de l'encyclopédie">${SECTIONS.map((section) =>
    `<a href="/encyclopedia/${section.key}/" data-tab="${section.key}"${section.key === active ? ' class="active"' : ""}>`
    + `${section.label}</a>`).join("")}</nav>`;
}

function home() {
  return `<p>Tout ce que le serveur connaît du monde des Douze, tiré directement de sa base : les chiffres sont
ceux du jeu, pas ceux d'un autre serveur.</p>
<ul class="wiki-cards encyclopedia-cards">${SECTIONS.map((section) => `<li class="wiki-card"><a href="/encyclopedia/${section.key}/">`
    + `<strong>${section.label}</strong><span>${section.description}</span></a></li>`).join("")}</ul>`;
}

/**
 * La coquille d'une rubrique (ou de l'accueil de l'encyclopédie, section absente). Le script y affiche la liste,
 * ou la fiche quand l'adresse porte un numéro.
 */
export function encyclopediaPage(sectionKey) {
  const section = SECTIONS.find((candidate) => candidate.key === sectionKey);
  return panel({
    title: section ? section.title : "L'encyclopédie",
    className: "encyclopedia",
    meta: section ? `<a href="/encyclopedia/">Encyclopédie</a>` : "",
    body: `${tabs(section?.key)}
<div data-encyclopedia${section ? ` data-section="${section.key}"` : ""}>
<noscript><p class="account-message account-error">Cette page a besoin de JavaScript.</p></noscript>
${section ? `<p class="encyclopedia-loading" data-loading>Chargement…</p>` : home()}
</div>`,
  });
}
