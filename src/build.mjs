// Construit le site statique dans dist/ : node src/build.mjs
// Réglages : SITE_URL (adresse publique, pour les liens du flux RSS), SITE_NAME, PLAY_PATH (page du jeu).
import { createHash } from "node:crypto";
import { cp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { loadChangelog, loadNews, loadWiki } from "./content.mjs";
import { latestRelease } from "./releases.mjs";
import { newsFeed } from "./feed.mjs";
import { downloadPage } from "./download.mjs";
import { accountPage, adminPage, desktopLoginPage } from "./account.mjs";
import { SECTIONS, encyclopediaPage } from "./encyclopedia.mjs";
import { sheetPage } from "./community.mjs";
import { eventsBox, eventsPage } from "./events.mjs";
import { ladderPage } from "./ladder.mjs";
import { shopPage } from "./shop.mjs";
import { wheelPage } from "./wheel.mjs";
import { escapeHtml, frenchDate, newsSummary, newsTabs, page, panel, serverStatus } from "./layout.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const contentDir = path.join(root, "content");
const outDir = path.resolve(root, process.env.OUT_DIR ?? "dist");

const site = {
  url: process.env.SITE_URL ?? "https://dofus.rawz06.fr",
  name: process.env.SITE_NAME ?? "Alaxar",
  tagline: "Le monde des Douze comme en 1.29",
  playPath: process.env.PLAY_PATH ?? "/play",
  // Dépôt GitHub dont les Releases portent les clients de bureau.
  clientReleasesRepo: process.env.CLIENT_RELEASES_REPO ?? "Emu129/Emu129-Uplauncher",
};

async function write(relativePath, content) {
  const file = path.join(outDir, relativePath);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, content);
}

function home({ news, changelog }) {
  const welcome = panel({
    title: `Bienvenue sur ${escapeHtml(site.name)}`,
    className: "welcome",
    body: `<p><strong>${escapeHtml(site.name)}</strong> fait revivre Dofus tel qu'il était en version 1.29.1 :
les zaaps, les donjons, les métiers, les combats au tour par tour et l'interface d'origine.</p>
<p>Pas besoin d'installer quoi que ce soit : le jeu se lance directement dans le navigateur.</p>
<div class="phone-only">${serverStatus()}</div>
<p class="cta-row"><a class="button button-secondary" href="/wiki/getting-started/">Premiers pas</a></p>`,
  });
  const latestNews = panel({
    title: "Dernières news",
    meta: `<a href="/news/">Toutes les news</a>`,
    body: news.slice(0, 4).map(newsSummary).join("") || "<p>Aucune news pour l'instant.</p>",
  });
  const updates = panel({
    title: "Dernières mises à jour",
    meta: `<a href="/changelog/">Tout le changelog</a>`,
    className: "changelog",
    body: changelog.latest.map((section) => `<h2><a href="/changelog/#${section.anchor}">`
      + `${escapeHtml(section.heading)}</a></h2>${section.html}`).join(""),
  });
  return `<div class="home">${welcome}\n${eventsBox()}\n${latestNews}\n${updates}</div>`;
}

/** Empreinte de la feuille de style, des scripts et des films : change à chaque modification, pour que le navigateur les recharge. */
async function assetVersion() {
  const hash = createHash("sha256");
  hash.update(await readFile(path.join(root, "static/css/style.css")));
  for (const folder of ["static/js", "static/swf"].map((name) => path.join(root, name))) {
    for (const file of (await readdir(folder)).sort()) hash.update(await readFile(path.join(folder, file)));
  }
  return hash.digest("hex").slice(0, 10);
}

async function build() {
  site.assetVersion = await assetVersion();
  const [news, wiki, adminWiki, changelog, release] = await Promise.all([
    loadNews(path.join(contentDir, "news")),
    loadWiki(path.join(contentDir, "wiki")),
    loadWiki(path.join(contentDir, "wiki", "admin")),
    loadChangelog(path.join(contentDir, "changelog.md")),
    latestRelease(site.clientReleasesRepo),
  ]);
  const common = { site, wiki, adminWiki };

  await rm(outDir, { recursive: true, force: true });
  await cp(path.join(root, "static"), outDir, { recursive: true });

  await write("index.html", page({ ...common, active: "home", body: home({ news, changelog }),
    scripts: ["/js/events.js"] }));

  await write("news/index.html", page({
    ...common, title: "News", active: "news",
    body: panel({ title: "Toutes les news", body: newsTabs("news")
      + (news.map(newsSummary).join("") || "<p>Aucune news.</p>") }),
  }));
  for (const item of news) {
    await write(`news/${item.slug}/index.html`, page({
      ...common, title: item.title, active: "news", description: item.excerpt,
      body: panel({
        title: escapeHtml(item.title),
        meta: `${frenchDate(item.date)} · ${escapeHtml(item.author)}`,
        body: `${item.html}<p class="back"><a href="/news/">Retour aux news</a></p>`,
      }),
    }));
  }

  const wikiIndex = wiki.map((entry) => `<li class="wiki-card"><a href="/wiki/${entry.slug}/">`
    + `<strong>${escapeHtml(entry.title)}</strong><span>${escapeHtml(entry.description)}</span></a></li>`).join("");
  await write("wiki/index.html", page({
    ...common, title: "Wiki", active: "wiki",
    body: panel({ title: "Le wiki", body: `<p>Tout ce qu'il faut savoir pour jouer sur ${escapeHtml(site.name)}.</p>`
      + `<ul class="wiki-cards">${wikiIndex}</ul>` }),
  }));
  for (const entry of wiki) {
    await write(`wiki/${entry.slug}/index.html`, page({
      ...common, title: entry.title, active: "wiki",
      description: entry.description,
      body: panel({
        title: escapeHtml(entry.title),
        meta: `<a href="/wiki/">Wiki</a>`,
        className: `wiki wiki-${entry.slug}`,
        body: entry.html,
      }),
    }));
  }

  // Wiki des maîtres du jeu : nginx ne sert /wiki/admin/ qu'à un maître du jeu connecté (voir docker/).
  const adminWikiIndex = adminWiki.map((entry) => `<li class="wiki-card"><a href="/wiki/admin/${entry.slug}/">`
    + `<strong>${escapeHtml(entry.title)}</strong><span>${escapeHtml(entry.description)}</span></a></li>`).join("");
  await write("wiki/admin/index.html", page({
    ...common, title: "Wiki des maîtres du jeu", active: "wiki",
    body: panel({ title: "Wiki des maîtres du jeu", meta: `<a href="/admin/">Administration</a>`,
      body: `<p>Réservé aux comptes maîtres du jeu.</p><ul class="wiki-cards">${adminWikiIndex}</ul>` }),
  }));
  for (const entry of adminWiki) {
    await write(`wiki/admin/${entry.slug}/index.html`, page({
      ...common, title: entry.title, active: "wiki", description: entry.description,
      body: panel({
        title: escapeHtml(entry.title),
        meta: `<a href="/wiki/admin/">Wiki des maîtres du jeu</a>`,
        className: `wiki wiki-admin-${entry.slug}`,
        body: entry.html,
      }),
    }));
  }

  await write("download/index.html", page({
    ...common, title: "Télécharger le client", active: "download",
    description: "Le client de bureau pour Windows, Mac et Linux.",
    body: downloadPage({ site, release }),
  }));

  await write("account/index.html", page({
    ...common, title: "Mon compte", active: "account",
    description: "Ton compte de jeu : personnages, mot de passe et question secrète.",
    body: accountPage(), scripts: ["/js/ogrines.js", "/js/account.js"],
  }));

  await write("admin/index.html", page({
    ...common, title: "Administration", active: "account",
    body: adminPage(), scripts: ["/js/ogrines.js", "/js/admin-ogrines.js", "/js/admin-bot-watch.js", "/js/admin-bots.js", "/js/account.js"],
  }));

  await write("desktop-login/index.html", page({
    ...common, title: "Connexion du client", active: "account",
    body: desktopLoginPage(), scripts: ["/js/desktop-login.js"],
  }));

  // Encyclopédie : une coquille par rubrique ; nginx sert aussi celle-ci pour les fiches (/encyclopedia/items/42/).
  await write("encyclopedia/index.html", page({
    ...common, title: "Encyclopédie", active: "encyclopedia",
    description: "Le bestiaire, les objets, les panoplies et les donjons du serveur.",
    body: encyclopediaPage(),
  }));
  for (const section of SECTIONS) {
    await write(`encyclopedia/${section.key}/index.html`, page({
      ...common, title: section.title, active: "encyclopedia", description: section.description,
      body: encyclopediaPage(section.key), scripts: ["/js/encyclopedia.js"],
    }));
  }

  await write("ladder/index.html", page({
    ...common, title: "Ladder", active: "ladder",
    description: "Les classements du serveur : personnages, guildes, métiers et succès.",
    body: ladderPage(), scripts: ["/js/ladder.js"],
  }));

  // Adresse ouverte par « Abonne-toi » dans le jeu (PAY_LINK des textes d'Emu129).
  await write("shop/index.html", page({
    ...common, title: "Boutique", active: "shop",
    description: "L'abonnement VIP et les services pour ton personnage.",
    body: shopPage(), scripts: ["/js/ogrines.js", "/js/character-preview.js", "/js/color-picker.js", "/js/services.js", "/js/server-offers.js"],
  }));

  await write("wheel/index.html", page({
    ...common, title: "Roue des ogrines", active: "shop",
    description: "Un tour gratuit par jour pour gagner des ogrines.",
    body: wheelPage(), scripts: ["/js/ogrines.js", "/js/wheel.js"],
  }));

  await write("characters/index.html", page({
    ...common, title: "Profil d'un personnage", active: "ladder",
    description: "Classe, guilde, équipement, métiers et succès d'un personnage du serveur.",
    body: sheetPage("character"), scripts: ["/js/community.js"],
  }));

  await write("guilds/index.html", page({
    ...common, title: "Page d'une guilde", active: "ladder",
    description: "Blason, niveau et membres d'une guilde du serveur.",
    body: sheetPage("guild"), scripts: ["/js/community.js"],
  }));

  await write("events/index.html", page({
    ...common, title: "Almanax et événements", active: "home",
    description: "La date du monde des Douze et le calendrier des événements du serveur.",
    body: eventsPage(), scripts: ["/js/events.js"],
  }));

  await write("changelog/index.html", page({
    ...common, title: changelog.title, active: "news",
    body: panel({ title: escapeHtml(changelog.title), className: "changelog", body: newsTabs("changelog") + changelog.html }),
  }));

  await write("404.html", page({
    ...common, title: "Page introuvable",
    body: panel({ title: "Page introuvable", body: `<p>Cette page s'est perdue quelque part entre Astrub et Incarnam.</p>`
      + `<p><a href="/">Retour à l'accueil</a></p>` }),
  }));

  await write("news.xml", newsFeed({ siteUrl: site.url, siteName: site.name, news,
    changelogSections: changelog.sections }));

  console.log(`Built ${news.length} news, ${wiki.length} wiki pages into ${path.relative(root, outDir) || "."}`);
}

await build();
