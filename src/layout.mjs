// Gabarits HTML du site, dans l'esprit des sites de jeux de 2009 (parchemin, cadres bruns, gros bouton « Jouer »).
import { escapeXml as escapeHtml } from "./feed.mjs";

export { escapeHtml };

const MONTHS_FR = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre",
  "novembre", "décembre"];

export function frenchDate(isoDate) {
  const [year, month, day] = isoDate.split("-").map(Number);
  return `${day === 1 ? "1er" : day} ${MONTHS_FR[month - 1]} ${year}`;
}

const MENU = [
  { href: "/", label: "Accueil", key: "home" },
  { href: "/news/", label: "News", key: "news" },
  { href: "/wiki/", label: "Wiki", key: "wiki" },
  { href: "/wiki/commands/", label: "Commandes", key: "commands" },
  { href: "/encyclopedia/", label: "Encyclopédie", key: "encyclopedia" },
  { href: "/ladder/", label: "Ladder", key: "ladder" },
  { href: "/shop/", label: "Boutique", key: "shop" },
  { href: "/download/", label: "Télécharger", key: "download" },
  { href: "/changelog/", label: "Changelog", key: "changelog" },
  { href: "/account/", label: "Mon compte", key: "account" },
];

function menu(active) {
  return MENU.map((item) => `<li><a href="${item.href}"${item.key === active ? ' class="active"' : ""}>`
    + `${item.label}</a></li>`).join("");
}

/** L'état des serveurs de jeu, rempli par static/js/servers.js. */
export function serverStatus() {
  return `<ul class="server-status" data-server-status aria-live="polite" hidden></ul>`;
}

function sidebar({ site, wiki, adminWiki = [] }) {
  const adminLinks = adminWiki.map((page) => `<li><a href="/wiki/admin/${page.slug}/">${escapeHtml(page.title)}</a></li>`)
    .join("");
  const wikiLinks = wiki.map((page) => `<li><a href="/wiki/${page.slug}/">${escapeHtml(page.title)}</a></li>`).join("");
  return `<aside class="sidebar">
  <a class="play-button" href="${site.playPath}"><span class="play-big">Jouer</span><span class="play-small">dans le navigateur, gratuit</span></a>
  <a class="download-button" href="/download/"><span class="download-button-title">Télécharger l'Uplauncher</span><span class="download-button-platforms">Windows · Mac · Linux</span></a>
  <section class="box">
    <h2 class="box-title">Le serveur</h2>
    <div class="box-body">
      <p class="server-name">${escapeHtml(site.name)}</p>
      ${serverStatus()}
      <ul class="facts">
        <li><span>Version</span> 1.29.1</li>
        <li><span>Client</span> web ou Uplauncher</li>
        <li><span>Prix</span> gratuit</li>
      </ul>
      <p class="small"><a href="/events/">Almanax et événements</a></p>
      <p class="small">Un projet de passionnés, sans lien avec l'éditeur du jeu.</p>
    </div>
  </section>
  <section class="box">
    <h2 class="box-title">Mon compte</h2>
    <div class="box-body"><ul class="links">
      <li><a href="/account/">Mes personnages et mot de passe</a></li>
    </ul></div>
  </section>
  <section class="box" data-game-master-only hidden>
    <h2 class="box-title">Maître du jeu</h2>
    <div class="box-body"><ul class="links">
      <li><a href="/admin/">Administration</a></li>
      ${adminLinks}
    </ul></div>
  </section>
  <section class="box">
    <h2 class="box-title">Ladder</h2>
    <div class="box-body"><ul class="links">
      <li><a href="/ladder/">Personnages</a></li>
      <li><a href="/ladder/?view=guilds">Guildes</a></li>
      <li><a href="/ladder/?view=jobs">Métiers</a></li>
      <li><a href="/ladder/?view=achievements">Succès</a></li>
    </ul></div>
  </section>
  <section class="box">
    <h2 class="box-title">Encyclopédie</h2>
    <div class="box-body"><ul class="links">
      <li><a href="/encyclopedia/monsters/">Bestiaire</a></li>
      <li><a href="/encyclopedia/items/">Objets</a></li>
      <li><a href="/encyclopedia/sets/">Panoplies</a></li>
      <li><a href="/encyclopedia/dungeons/">Donjons</a></li>
    </ul></div>
  </section>
  <section class="box">
    <h2 class="box-title">Le wiki</h2>
    <div class="box-body"><ul class="links">${wikiLinks}</ul></div>
  </section>
  <section class="box">
    <h2 class="box-title">Suivre</h2>
    <div class="box-body"><ul class="links">
      <li><a href="/news.xml">Flux RSS des news</a></li>
      <li><a href="/changelog/">Dernières mises à jour</a></li>
    </ul></div>
  </section>
</aside>`;
}

/** Page complète : bandeau, menu, colonne de gauche et contenu. */
export function page({ site, wiki, adminWiki, title, active, description = "", body, scripts = [] }) {
  const fullTitle = title ? `${escapeHtml(title)} - ${escapeHtml(site.name)}` : escapeHtml(site.name);
  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${fullTitle}</title>
<meta name="description" content="${escapeHtml(description || site.tagline)}">
<link rel="icon" href="/img/emblem.svg" type="image/svg+xml">
<link rel="alternate" type="application/rss+xml" title="Les news du serveur ${escapeHtml(site.name)}" href="/news.xml">
<link rel="stylesheet" href="/css/style.css?v=${site.assetVersion}">
</head>
<body>
<div class="page">
  <header class="banner">
    <a class="logo" href="/" aria-label="Accueil">
      <img class="logo-emblem" src="/img/emblem.svg" alt="" width="84" height="84">
      <span class="logo-text">${escapeHtml(site.name)}<small>${escapeHtml(site.tagline)}</small></span>
    </a>
    <a class="banner-play" href="${site.playPath}">Jouer maintenant</a>
  </header>
  <nav class="menu"><ul>${menu(active)}<li class="menu-play"><a href="${site.playPath}">Jouer</a></li></ul></nav>
  <div class="columns">
    ${sidebar({ site, wiki, adminWiki })}
    <main class="content">
${body}
    </main>
  </div>
  <footer class="footer">
    <p>${escapeHtml(site.name)} · serveur Dofus 1.29.1 fait par des fans · ${new Date().getUTCFullYear()}</p>
    <p class="small">Dofus est une marque d'Ankama. Ce site n'est ni géré ni approuvé par Ankama.</p>
  </footer>
</div>
${["/js/session.js", "/js/site.js", "/js/common.js", "/js/servers.js", ...scripts].map((src) => `<script src="${src}?v=${site.assetVersion}" defer></script>`).join("\n")}
</body>
</html>
`;
}

/** Un bloc de contenu à bandeau de titre, comme les encarts des sites de l'époque. */
export function panel({ title, meta = "", body, className = "" }) {
  return `<article class="panel ${className}">
  <header class="panel-title"><h1>${title}</h1>${meta ? `<span class="panel-meta">${meta}</span>` : ""}</header>
  <div class="panel-body">${body}</div>
</article>`;
}

export function newsSummary(item) {
  return `<article class="news-item">
  <header class="news-head">
    <h2><img class="news-badge" src="/img/news/${item.category}.png" alt="${item.category}" width="60" height="26">`
    + `<a href="/news/${item.slug}/">${escapeHtml(item.title)}</a></h2>
    <span class="news-date">${frenchDate(item.date)}</span>
  </header>
  <p>${escapeHtml(item.excerpt)}</p>
  <p class="more"><a href="/news/${item.slug}/">Lire la suite</a></p>
</article>`;
}
