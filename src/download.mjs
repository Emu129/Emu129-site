// Page « Télécharger » : l'Uplauncher de la dernière release d'Emu129-Uplauncher.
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
    title: "Télécharger l'Uplauncher",
    className: "download",
    body: `<div data-release-repo="${escapeHtml(release.repo)}">
<p>${escapeHtml(site.name)} se joue directement <a href="${site.playPath}">dans le navigateur</a>. Si tu préfères une
vraie application, dans sa propre fenêtre, installe l'<strong>Uplauncher</strong> : ce seul programme installe le jeu, le
tient à jour et te connecte à ton compte.</p>
<p class="release-version">${version} · <a data-release-link href="${escapeHtml(release.url)}">notes de version</a></p>
<ul class="download-cards">${PLATFORMS.map((platform) => card(platform, release)).join("")}</ul>

<h2>Installer</h2>
<h3>Windows</h3>
<p>Lance <code>Alaxar_…-setup.exe</code> et suis l'installation. Le programme n'est pas signé : si Windows affiche
« Windows a protégé votre ordinateur », clique sur <em>Informations complémentaires</em> puis
<em>Exécuter quand même</em>.</p>
<h3>Mac</h3>
<p>Ouvre le <code>.dmg</code> et glisse <strong>Alaxar</strong> dans Applications. L'application n'est pas signée par
Apple : au premier lancement, macOS la bloque. Va dans <em>Réglages Système</em>, <em>Confidentialité et sécurité</em>,
puis clique sur <em>Ouvrir quand même</em>.</p>
<h3>Linux</h3>
<p>Place le fichier <code>.AppImage</code> dans un dossier qui t'appartient, rends-le exécutable (clic droit,
<em>Propriétés</em>, ou <code>chmod +x</code>), puis lance-le.</p>

<h2>Jouer</h2>
<p>Au premier lancement, choisis le dossier du jeu et clique sur <strong>Installer</strong>. Connecte-toi ensuite à ton
compte, puis clique sur <strong>Jouer</strong> : le jeu s'ouvre directement sur le serveur.</p>

<h2>Mises à jour</h2>
<p>Rien à faire : à chaque lancement, l'Uplauncher se met à jour lui-même, puis télécharge seulement les fichiers du jeu
qui ont changé.</p>

<h2 id="old-client">Tu as déjà l'ancien client Dofus ?</h2>
<p>Il marche encore, mais il n'y en aura plus de nouvelle version : passe à l'Uplauncher. Il reprend tout seul les
réglages de l'ancien client la première fois que tu joues. Une fois que tout va bien, tu peux désinstaller l'ancien
« Dofus ».</p>
</div>`,
  });
}
