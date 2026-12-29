// Flux RSS des news (/news.xml). Le serveur Emu129 le lit pour l'écran de connexion du jeu
// (réglage emu.server.news-feed) ; c'est aussi un flux RSS ordinaire pour les lecteurs de flux.

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Texte d'un élément XML. Les guillemets restent tels quels : le client 1.29 n'en décode pas les entités. */
export function escapeXmlText(text) {
  return String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** Texte d'un attribut (HTML ou XML). */
export function escapeXml(text) {
  return escapeXmlText(text).replace(/"/g, "&quot;");
}

/** Date RFC 822 à minuit UTC, comme le client l'attend : « Fri, 4 Dec 2026 00:00:00 GMT ». */
export function rfc822(isoDate) {
  const date = new Date(`${isoDate}T00:00:00Z`);
  return `${DAYS[date.getUTCDay()]}, ${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()} 00:00:00 GMT`;
}

export function absoluteUrl(siteUrl, pathOrUrl) {
  if (!pathOrUrl) return "";
  return new URL(pathOrUrl, `${siteUrl.replace(/\/$/, "")}/`).href;
}

/** Les news, puis chaque section datée du changelog, les plus récentes en premier. */
export function feedEntries(news, changelogSections = []) {
  const entries = news.map((item) => ({ ...item, path: `/news/${item.slug}/` }));
  for (const section of changelogSections) {
    if (!section.date) continue;
    entries.push({ title: section.version ? `Alaxar ${section.version}` : `Changelog du ${section.heading}`, date: section.date, icon: "/img/news/changelog.png",
      excerpt: section.excerpt, path: `/changelog/#${section.anchor}` });
  }
  // Tri stable : à date égale, les news restent avant le changelog.
  return entries.sort((a, b) => b.date.localeCompare(a.date));
}

export function newsFeed({ siteUrl, siteName, news, changelogSections = [] }) {
  const items = feedEntries(news, changelogSections).map((item) => {
    const link = absoluteUrl(siteUrl, item.path);
    const icon = item.icon ? `<icon>${escapeXmlText(absoluteUrl(siteUrl, item.icon))}</icon>` : "";
    return `<item><title>${escapeXmlText(item.title)}</title><link>${escapeXmlText(link)}</link>`
      + `<guid isPermaLink="true">${escapeXmlText(link)}</guid><pubDate>${rfc822(item.date)}</pubDate>${icon}`
      + `<description>${escapeXmlText(item.excerpt)}</description></item>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel>`
    + `<title>${escapeXmlText(siteName)}</title><link>${escapeXmlText(absoluteUrl(siteUrl, "/"))}</link>`
    + `<description>Les news du serveur ${escapeXmlText(siteName)}</description><language>fr</language>`
    + `${items.join("")}</channel></rss>\n`;
}
