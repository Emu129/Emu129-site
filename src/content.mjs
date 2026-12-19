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

/**
 * Les news de content/news, la plus récente d'abord. Nom de fichier : AAAA-MM-JJ-titre.md.
 * En-tête : title (obligatoire), date (sinon celle du nom), icon (image pour l'écran de connexion, facultative).
 */
export async function loadNews(directory) {
  const news = [];
  for (const file of await markdownFiles(directory)) {
    const { data, body } = parseFrontMatter(await readFile(path.join(directory, file), "utf8"));
    const date = data.date ?? /^(\d{4}-\d{2}-\d{2})-/.exec(file)?.[1];
    if (!data.title) throw new Error(`${file}: missing title`);
    if (!date || Number.isNaN(Date.parse(`${date}T00:00:00Z`))) throw new Error(`${file}: missing or invalid date`);
    news.push({
      slug: slugFromFile(file),
      title: data.title,
      date,
      icon: data.icon ?? "",
      author: data.author ?? "L'équipe Emu129",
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

/** Le changelog : un seul fichier, une section « ## » par version ou par date. */
export async function loadChangelog(file) {
  const { data, body } = parseFrontMatter(await readFile(file, "utf8"));
  const sections = body.split(/^(?=## )/m).filter((part) => part.startsWith("## "));
  return {
    title: data.title ?? "Changelog",
    html: renderMarkdown(body),
    latest: sections.slice(0, 2).map((section) => {
      const [heading, ...rest] = section.split("\n");
      return { heading: heading.replace(/^## /, "").trim(), html: renderMarkdown(rest.join("\n")) };
    }),
  };
}
