// Page « Télécharger » : les clients de bureau de la dernière release d'Emu129-client-ruffle.
import { escapeHtml, panel } from "./layout.mjs";
import { PLATFORMS, formatSize } from "./releases.mjs";

function card(platform, release) {
  const asset = release.assets[platform.key];
  const href = asset ? asset.url : release.url;
  const size = asset ? formatSize(asset.size) : "";
  return `<li><a class="download-card download-${platform.key}" data-platform="${platform.key}" href="${escapeHtml(href)}">
  <strong>${platform.label}</strong>
  <span class="download-detail">${platform.detail}</span>
  <span class="download-size" data-size>${size}</span>
</a></li>`;
}

export function downloadPage({ site, release }) {
  const version = release.version ? `Version <strong data-release-version>${escapeHtml(release.version)}</strong>`
    : `<strong data-release-version>Dernière version</strong>`;
  return panel({
    title: "Télécharger le client",
    className: "download",
    body: `<div data-release-repo="${escapeHtml(release.repo)}">
<p>${escapeHtml(site.name)} se joue directement <a href="${site.playPath}">dans le navigateur</a>. Si tu préfères une
vraie application, dans sa propre fenêtre, le client de bureau est fait pour toi.</p>
<p class="release-version">${version} · <a data-release-link href="${escapeHtml(release.url)}">notes de version</a></p>
<ul class="download-cards">${PLATFORMS.map((platform) => card(platform, release)).join("")}</ul>

<h2>Installer</h2>
<h3>Windows</h3>
<p>Lance <code>Dofus-Setup-…exe</code> et suis l'installation. Le programme n'est pas signé : si Windows affiche
« Windows a protégé votre ordinateur », clique sur <em>Informations complémentaires</em> puis
<em>Exécuter quand même</em>.</p>
<h3>Mac</h3>
<p>Ouvre le <code>.dmg</code> et glisse <strong>Dofus</strong> dans Applications. L'application n'est pas signée par
Apple : au premier lancement, macOS la bloque. Va dans <em>Réglages Système</em>, <em>Confidentialité et sécurité</em>,
puis clique sur <em>Ouvrir quand même</em>.</p>
<h3>Linux</h3>
<p>Extrais l'archive dans un dossier qui t'appartient, puis lance <code>./launch.sh</code> : Dofus s'ajoute aussi au menu
des applications. Il faut ALSA (<code>libasound2</code>) et, sous X11, <code>libxkbcommon-x11</code>, présents sur la
plupart des distributions.</p>

<h2>Se connecter</h2>
<p>Dans la liste des serveurs, choisis <strong>Perso</strong>, puis <strong>En ligne</strong>.</p>

<h2>Mises à jour</h2>
<p>Le client se met à jour tout seul à chaque lancement : il récupère les fichiers du jeu qui ont changé, sans
réinstaller. Il ne faut retélécharger une nouvelle version que de temps en temps, quand elle est annoncée dans les
<a href="/news/">news</a>.</p>
</div>`,
  });
}
