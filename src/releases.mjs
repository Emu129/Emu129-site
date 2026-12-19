// Dernière version des clients de bureau, publiée dans les Releases GitHub d'Emu129-client-ruffle.
// Lue à la construction du site ; la page la relit aussi dans le navigateur (static/js/site.js), pour rester à jour
// entre deux déploiements.

export const PLATFORMS = [
  { key: "windows", label: "Windows", detail: "Windows 10 et 11, 64 bits", pattern: /\.exe$/i },
  { key: "mac", label: "Mac", detail: "puces M et Intel", pattern: /\.dmg$/i },
  { key: "linux", label: "Linux", detail: "x86_64, archive .tar.gz", pattern: /linux.*\.tar\.gz$/i },
];

/** Associe à chaque plateforme le fichier de la release qui lui correspond. */
export function pickAssets(assets) {
  const picked = {};
  for (const platform of PLATFORMS) {
    const asset = assets.find((candidate) => platform.pattern.test(candidate.name));
    if (asset) {
      picked[platform.key] = { name: asset.name, url: asset.browser_download_url, size: asset.size };
    }
  }
  return picked;
}

export function formatSize(bytes) {
  return `${Math.round(bytes / 1_000_000)} Mo`;
}

/** Sans réseau ou sans release, les boutons mènent à la page des Releases. */
export function fallbackRelease(repo) {
  return { repo, version: "", url: `https://github.com/${repo}/releases/latest`, assets: {} };
}

export async function latestRelease(repo, { fetchImpl = fetch, timeoutMs = 8000 } = {}) {
  try {
    const response = await fetchImpl(`https://api.github.com/repos/${repo}/releases/latest`, {
      headers: { accept: "application/vnd.github+json", "user-agent": "emu129-site-build" },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const release = await response.json();
    return { repo, version: release.tag_name ?? "", url: release.html_url, assets: pickAssets(release.assets ?? []) };
  } catch (error) {
    console.warn(`Latest release of ${repo} unavailable (${error.message}): download buttons link to the releases page`);
    return fallbackRelease(repo);
  }
}
