// Filtre des tableaux de commandes du wiki : un champ de recherche au-dessus de chaque page qui en contient.
(function () {
  var panel = document.querySelector(".wiki-commands .panel-body, .wiki-admin-console .panel-body");
  if (!panel) return;
  var tables = panel.querySelectorAll("table");
  if (!tables.length) return;

  var field = document.createElement("input");
  field.type = "search";
  field.className = "command-filter";
  field.placeholder = "Chercher une commande (ex. item, tp, level)…";
  field.setAttribute("aria-label", "Chercher une commande");
  panel.insertBefore(field, panel.firstChild);

  field.addEventListener("input", function () {
    var query = field.value.trim().toLowerCase();
    tables.forEach(function (table) {
      var visible = 0;
      table.querySelectorAll("tbody tr").forEach(function (row) {
        var match = !query || row.textContent.toLowerCase().indexOf(query) !== -1;
        row.hidden = !match;
        if (match) visible++;
      });
      table.hidden = visible === 0;
    });
  });
})();

// Page Télécharger : relit la dernière release sur GitHub (la page construite peut dater) et met en avant le
// système du visiteur.
(function () {
  var root = document.querySelector("[data-release-repo]");
  if (!root) return;
  var patterns = { windows: /\.exe$/i, mac: /\.dmg$/i, linux: /\.AppImage$/i };

  var agent = navigator.userAgent;
  var mine = /Windows/i.test(agent) ? "windows" : /Mac OS X|Macintosh/i.test(agent) ? "mac"
    : /Linux/i.test(agent) && !/Android/i.test(agent) ? "linux" : null;
  if (mine) {
    var own = root.querySelector('[data-platform="' + mine + '"]');
    if (own) own.classList.add("download-mine");
  }

  if (!window.fetch) return;
  fetch("https://api.github.com/repos/" + root.getAttribute("data-release-repo") + "/releases/latest",
    { headers: { Accept: "application/vnd.github+json" } })
    .then(function (response) { return response.ok ? response.json() : null; })
    .then(function (release) {
      if (!release || !release.assets) return;
      var version = root.querySelector("[data-release-version]");
      if (version && release.tag_name) version.textContent = release.tag_name;
      var link = root.querySelector("[data-release-link]");
      if (link && release.html_url) link.href = release.html_url;
      Object.keys(patterns).forEach(function (key) {
        var cardLink = root.querySelector('[data-platform="' + key + '"]');
        var asset = release.assets.filter(function (a) { return patterns[key].test(a.name); })[0];
        if (!cardLink || !asset) return;
        cardLink.href = asset.browser_download_url;
        var size = cardLink.querySelector("[data-size]");
        if (size) size.textContent = Math.round(asset.size / 1000000) + " Mo";
      });
    })
    .catch(function () { /* les liens de la page construite restent */ });
})();

// Liens réservés aux maîtres du jeu (wiki des MJ, administration) : montrés seulement à un maître du jeu connecté.
// Ce n'est qu'un confort : les pages elles-mêmes sont protégées par le serveur.
(function () {
  var hidden = document.querySelectorAll("[data-game-master-only]");
  if (!hidden.length || !window.AlaxarSession) return;
  window.AlaxarSession.ready.then(function (me) {
    if (!me || !me.gameMaster) return;
    hidden.forEach(function (element) { element.hidden = false; });
  });
})();

// Menu du téléphone : le navigateur l'ouvre et le ferme seul (attribut popover). Ouvert, il se ferme si l'écran devient
// assez large pour le menu en ligne (tablette que l'on tourne).
(function () {
  var menu = document.getElementById("menu");
  if (!menu || !menu.hidePopover || !window.matchMedia) return;
  window.matchMedia("(max-width: 860px)").addEventListener("change", function () { menu.hidePopover(); });
})();
