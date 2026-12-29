// Lecture du contenu : fichiers Markdown avec un en-tête « front matter » simple (clé: valeur).
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { Marked } from "marked";

const marked = new Marked({ gfm: true });

/** Sépare l'en-tête (entre deux lignes « --- ») du corps Markdown. */
export function parseFrontMatter(source) {
  const text = source.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
  const match = /^---\n([\s\S]*?)\n---\n?/.exec(text);
  if (!match) {
    return { data: {}, body: text };
  }
  const data = {};
  for (const line of match[1].split("\n")) {
    const separator = line.indexOf(":");
    if (separator <= 0) continue;
    const key = line.slice(0, separator).trim();
    let value = line.slice(separator + 1).trim();
    if (/^(["']).*\1$/.test(value)) value = value.slice(1, -1);
    data[key] = value;
  }
  return { data, body: text.slice(match[0].length) };
}

export function renderMarkdown(body) {
  return marked.parse(body);
}

/** Premier paragraphe du texte, sans balises, pour les résumés. */
export function excerpt(body, maxLength = 280) {
  const paragraph = body.split(/\n\s*\n/).map((block) => block.trim())
    .find((block) => block && !block.startsWith("#") && !block.startsWith("|") && !block.startsWith("!")) ?? "";
  const plain = paragraph
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[*_`>]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return plain.length > maxLength ? `${plain.slice(0, maxLength - 1).trimEnd()}…` : plain;
}

function slugFromFile(file) {
  return path.basename(file, ".md").replace(/^\d{4}-\d{2}-\d{2}-/, "");
}

async function markdownFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  return entries.filter((entry) => entry.isFile() && entry.name.endsWith(".md")).map((entry) => entry.name).sort();
}

/** Catégories des news, chacune avec son badge (static/img/news/<catégorie>.png), montré aussi en jeu. */
export const NEWS_CATEGORIES = { news: "News", maj: "Mise à jour", changelog: "Changelog" };

const FRENCH_MONTHS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre",
  "octobre", "novembre", "décembre"];

/** « 19 décembre 2026 » (ou « 1er ») en AAAA-MM-JJ ; null pour un autre titre. */
export function parseFrenchDate(text) {
  const match = /(\d{1,2})(?:er)?\s+([a-zéû]+)\s+(\d{4})/i.exec(text);
  const month = match ? FRENCH_MONTHS.indexOf(match[2].toLowerCase()) : -1;
  if (month < 0) return null;
  return `${match[3]}-${String(month + 1).padStart(2, "0")}-${match[1].padStart(2, "0")}`;
}

export function slugify(text) {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/**
 * Les news de content/news, la plus récente d'abord. Nom de fichier : AAAA-MM-JJ-titre.md.
 * En-tête : title (obligatoire), date (sinon celle du nom), category (news ou maj, news par défaut), icon (image
 * pour l'écran de connexion, sinon le badge de la catégorie).
 */
export async function loadNews(directory) {
  const news = [];
  for (const file of await markdownFiles(directory)) {
    const { data, body } = parseFrontMatter(await readFile(path.join(directory, file), "utf8"));
    const date = data.date ?? /^(\d{4}-\d{2}-\d{2})-/.exec(file)?.[1];
    if (!data.title) throw new Error(`${file}: missing title`);
    if (!date || Number.isNaN(Date.parse(`${date}T00:00:00Z`))) throw new Error(`${file}: missing or invalid date`);
    const category = data.category ?? "news";
    if (!(category in NEWS_CATEGORIES)) throw new Error(`${file}: unknown category ${category}`);
    news.push({
      slug: slugFromFile(file),
      title: data.title,
      date,
      category,
      icon: data.icon ?? `/img/news/${category}.png`,
      author: data.author ?? "L'équipe Alaxar",
      excerpt: data.summary ?? excerpt(body),
      html: renderMarkdown(body),
    });
  }
  return news.sort((a, b) => b.date.localeCompare(a.date) || b.slug.localeCompare(a.slug));
}

/** Les pages du wiki, rangées par « order » puis par titre. En-tête : title, order, description. */
export async function loadWiki(directory) {
  const pages = [];
  for (const file of await markdownFiles(directory)) {
    const { data, body } = parseFrontMatter(await readFile(path.join(directory, file), "utf8"));
    if (!data.title) throw new Error(`${file}: missing title`);
    pages.push({
      slug: slugFromFile(file),
      title: data.title,
      order: Number(data.order ?? 100),
      description: data.description ?? excerpt(body, 160),
      html: renderMarkdown(body),
    });
  }
  return pages.sort((a, b) => a.order - b.order || a.title.localeCompare(b.title, "fr"));
}

/**
 * Le changelog : un seul fichier, une section « ## » par version (« ## 1.2.0 - 29 décembre 2026 »). Chaque section a une
 * ancre ; celles qui portent une date passent aussi dans le flux des news, avec le badge Changelog.
 */
export async function loadChangelog(file) {
  const { data, body } = parseFrontMatter(await readFile(file, "utf8"));
  const sections = body.split(/^(?=## )/m).filter((part) => part.startsWith("## ")).map((section) => {
    const [heading, ...rest] = section.split("\n");
    const title = heading.replace(/^## /, "").trim();
    const text = rest.join("\n");
    const date = parseFrenchDate(title);
    const version = /^\d+\.\d+\.\d+(?= )/.exec(title)?.[0] ?? null;
    // Ancre stable : la version, sinon la date ISO, sinon le titre.
    return { heading: title, version, anchor: version ? slugify(version) : date ?? slugify(title), date, html: renderMarkdown(text),
      excerpt: excerpt(text.replace(/^- /gm, "").replace(/\n(?!\n)/g, " "), 200) };
  });
  // Ancres sur les titres de section, pour les liens du flux.
  let index = 0;
  const html = renderMarkdown(body).replace(/<h2>/g, () => `<h2 id="${sections[index++]?.anchor ?? ""}">`);
  return { title: data.title ?? "Changelog", html, sections, latest: sections.slice(0, 2) };
}
