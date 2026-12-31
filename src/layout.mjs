// Gabarits HTML du site, dans l'esprit des sites de jeux de 2009 (parchemin, cadres bruns, gros bouton « Jouer »).
import { escapeXml as escapeHtml } from "./feed.mjs";

export { escapeHtml };

const MONTHS_FR = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre",
  "novembre", "décembre"];

export function frenchDate(isoDate) {
  const [year, month, day] = isoDate.split("-").map(Number);
  return `${day === 1 ? "1er" : day} ${MONTHS_FR[month - 1]} ${year}`;
}

// Les rubriques, et rien d'autre : les commandes sont dans le wiki, le changelog avec les news, et le téléchargement a
// son bouton dans la colonne, et un lien en pied de page.
const MENU = [
  { href: "/", label: "Accueil", key: "home" },
  { href: "/news/", label: "News", key: "news" },
  { href: "/wiki/", label: "Wiki", key: "wiki" },
  { href: "/encyclopedia/", label: "Encyclopédie", key: "encyclopedia" },
  { href: "/ladder/", label: "Ladder", key: "ladder" },
  { href: "/shop/", label: "Boutique", key: "shop" },
  { href: "/account/", label: "Mon compte", key: "account" },
];

function menu(active) {
  return MENU.map((item) => `<li class="menu-${item.key}"><a href="${item.href}"`
    + `${item.key === active ? ' class="active" aria-current="page"' : ""}>${item.label}</a></li>`).join("");
}

function tabs(label, active, pages) {
  return `<nav class="encyclopedia-tabs" aria-label="${label}">` + pages.map(([key, href, title]) =>
    `<a href="${href}"${key === active ? ' class="active" aria-current="page"' : ""}>${title}</a>`).join("") + `</nav>`;
}

/** Les onglets communs à la boutique et à la roue. */
export function shopTabs(active) {
  return tabs("Boutique et roue", active, [["shop", "/shop/", "Boutique"], ["wheel", "/wheel/", "Roue des ogrines"]]);
}

/** Les onglets communs aux news et au changelog. */
export function newsTabs(active) {
  return tabs("News et mises à jour", active, [["news", "/news/", "News"], ["changelog", "/changelog/", "Changelog"]]);
}

/** L'état des serveurs de jeu, rempli par static/js/servers.js. */
export function serverStatus() {
  return `<ul class="server-status" data-server-status aria-live="polite" hidden></ul>`;
}

/** La colonne : jouer, l'état des serveurs, et les pages du wiki quand on y est. Le reste est dans le menu. */
function sidebar({ site, wiki, adminWiki = [], active }) {
  const adminLinks = adminWiki.map((page) => `<li><a href="/wiki/admin/${page.slug}/">${escapeHtml(page.title)}</a></li>`)
    .join("");
  const wikiLinks = wiki.map((page) => `<li><a href="/wiki/${page.slug}/">${escapeHtml(page.title)}</a></li>`).join("");
  const wikiBox = `<section class="box">
    <h2 class="box-title">Le wiki</h2>
    <div class="box-body"><ul class="links">${wikiLinks}</ul></div>
  </section>`;
  return `<aside class="sidebar">
  <a class="play-button" href="${site.playPath}"><span class="play-big">Jouer</span><span class="play-small">dans le navigateur, gratuit</span></a>
  <a class="download-button" href="/download/"><span class="download-button-title">Télécharger l'Uplauncher</span><span class="download-button-platforms">Windows · Mac · Linux</span></a>
  ${active === "wiki" ? wikiBox : ""}
  <section class="box">
    <h2 class="box-title">Les serveurs</h2>
    <div class="box-body">
      ${serverStatus()}
      <ul class="links"><li><a href="/events/">Almanax et événements</a></li></ul>
    </div>
  </section>
  <section class="box" data-game-master-only hidden>
    <h2 class="box-title">Maître du jeu</h2>
    <div class="box-body"><ul class="links">
      <li><a href="/admin/">Administration</a></li>
      ${adminLinks}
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
<a class="skip-link" href="#content">Aller au contenu</a>
<div class="page">
  <header class="banner">
    <button class="menu-button" type="button" popovertarget="menu">Menu</button>
    <a class="logo" href="/" aria-label="Accueil">
      <img class="logo-emblem" src="/img/emblem.svg" alt="" width="60" height="60">
      <span class="logo-text">${escapeHtml(site.name)}<small>${escapeHtml(site.tagline)}</small></span>
    </a>
  </header>
  <nav class="menu" id="menu" popover aria-label="Menu principal"><ul>${menu(active)}<li class="menu-play"><a href="${site.playPath}">Jouer</a></li></ul></nav>
  <div class="columns">
    ${sidebar({ site, wiki, adminWiki, active })}
    <main class="content" id="content" tabindex="-1">
${body}
    </main>
  </div>
  <footer class="footer">
    <ul class="footer-links">
      <li><a href="/download/">Télécharger</a></li>
      <li><a href="/wiki/commands/">Commandes</a></li>
      <li><a href="/changelog/">Changelog</a></li>
      <li><a href="/events/">Événements</a></li>
      <li><a href="/news.xml">Flux RSS</a></li>
    </ul>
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
