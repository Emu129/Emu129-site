// Ce que partagent les pages qui lisent l'API du serveur : création d'éléments, et choix du serveur de jeu. Avec un
// seul serveur (ou un serveur Emu129 qui n'annonce pas sa liste), aucun choix n'apparaît.
(function () {
  var STORAGE_KEY = "alaxar.server";
  var NO_PICTURE = "/img/no-picture.svg";

  // Numéro et nom des rangs, dans l'ordre du client (lang ranks).
  var GUILD_RANKS = [
    [1, "Meneur"], [2, "Bras Droit"], [3, "Trésorier"], [4, "Protecteur"], [5, "Artisan"], [6, "Réserviste"],
    [7, "Larbin"], [8, "Gardien"], [9, "Eclaireur"], [10, "Espion"], [11, "Diplomate"], [12, "Secrétaire"],
    [33, "Tueur de familiers"], [32, "Traître"], [31, "Braconnier"], [30, "Chercheur de trésors"], [29, "Voleur"],
    [28, "Initié"], [27, "Assassin"], [26, "Gouverneur"], [25, "Muse"], [24, "Conseiller"], [23, "Elu"],
    [21, "Guide"], [22, "Mentor"], [20, "Recruteur"], [19, "Eleveur"], [18, "Marchand"], [17, "Apprenti"],
    [0, "À l'essai"], [16, "Bourreau"], [15, "Déserteur"], [14, "Boulet"], [13, "Pénitent"], [34, "Mascotte"],
    [35, "Tueur de Percepteur"],
  ];

  // Petit constructeur d'éléments : el("a", { href: "/x", className: "y" }, ["texte", autreElement]).
  // Les données reçues ne passent jamais par innerHTML.
  function el(tag, attributes, children) {
    var node = document.createElement(tag);
    Object.keys(attributes || {}).forEach(function (key) {
      var value = attributes[key];
      if (value === null || value === undefined || value === false) return;
      if (key === "className") node.className = value;
      else if (key === "text") node.textContent = value;
      else node.setAttribute(key, value === true ? "" : value);
    });
    (children || []).forEach(function (child) {
      if (child === null || child === undefined || child === false) return;
      node.appendChild(typeof child === "string" || typeof child === "number"
        ? document.createTextNode(String(child)) : child);
    });
    return node;
  }

  function number(value) {
    return Number(value).toLocaleString("fr-FR");
  }

  /**
   * Un dessin du jeu (« items/16/41 »), pris dans les fichiers du client que le site relaie. Sans dessin, ou s'il
   * manque : une icône neutre. Rien si le serveur est trop ancien pour en parler (path absent).
   */
  function picture(path, className) {
    if (path === undefined || path === null) return null;
    var image = el("img", { className: className || "game-icon", alt: "", loading: "lazy", decoding: "async" });
    image.addEventListener("error", function () {
      if (image.getAttribute("src") !== NO_PICTURE) image.src = NO_PICTURE;
    });
    image.src = path ? "/images/" + path + ".webp" : NO_PICTURE;
    return image;
  }

  function remembered() {
    try { return Number(localStorage.getItem(STORAGE_KEY)); } catch (error) { return 0; }
  }

  function remember(id) {
    try { localStorage.setItem(STORAGE_KEY, String(id)); } catch (error) { /* navigation privée */ }
  }

  var list;
  /** Les serveurs de jeu, dans l'ordre de l'écran de connexion ; vide si le serveur ne donne pas la liste. */
  function servers() {
    if (!list) {
      list = fetch("/api/servers", { headers: { Accept: "application/json" } })
        .then(function (response) { return response.ok ? response.json() : []; })
        .then(function (found) { return Array.isArray(found) ? found : []; })
        .catch(function () { return []; });
      // Pas de réponse : redemandé la prochaine fois, le serveur peut être revenu.
      list.then(function (found) { if (!found.length) list = null; });
    }
    return list;
  }

  /** /characters/643/Nom/ et /guilds/643/12/ : le serveur, puis le nom ou le numéro. Null ailleurs. */
  function sheetAddress() {
    var match = location.pathname.match(/^\/(?:characters|guilds)\/(\d+)\/([^/]+)\/?$/);
    return match ? { server: Number(match[1]), key: decodeURIComponent(match[2]) } : null;
  }

  /** Le serveur demandé par l'adresse (?server=643), sinon le dernier choisi, sinon le premier. */
  function choose(found, search, last) {
    var sheet = sheetAddress();
    var asked = sheet ? sheet.server : Number(new URLSearchParams(search).get("server"));
    function byId(id) { return found.filter(function (server) { return server.id === id; })[0]; }
    return byId(asked) || byId(last) || found[0] || null;
  }

  var current;
  function currentServer() {
    if (!current) {
      current = servers().then(function (found) {
        var server = choose(found, location.search, remembered());
        if (server && found.length > 1) remember(server.id);
        return server;
      });
    }
    return current;
  }

  /** L'adresse d'une page du serveur de jeu choisi : gameApi("/encyclopedia/filters"). */
  function gameApi(path) {
    return Promise.all([servers(), currentServer()]).then(function (results) {
      return results[0].length > 1 ? "/api/servers/" + results[1].id + path : "/api" + path;
    });
  }

  /** Lit une page publique du serveur de jeu choisi ; { notFound: true } si elle n'existe pas, refusé s'il est arrêté. */
  function read(path) {
    return gameApi(path).then(function (address) {
      return fetch(address, { headers: { Accept: "application/json" } });
    }).then(function (response) {
      if (response.status === 404) return { notFound: true };
      if (!response.ok) throw new Error(String(response.status));
      return response.json();
    });
  }

  function clear(node) {
    while (node.firstChild) node.removeChild(node.firstChild);
  }

  /** Les boutons de page d'une liste { page, pageCount } ; go(numéro) quand on en choisit une. */
  function renderPager(pager, page, go) {
    clear(pager);
    if (page.pageCount <= 1) return;
    function button(target, label, isCurrent) {
      var node = el("button", { type: "button", className: "button button-small" + (isCurrent ? " current" : ""),
        text: label, disabled: isCurrent, "aria-current": isCurrent ? "page" : null });
      node.addEventListener("click", function () { go(target); });
      return node;
    }
    if (page.page > 1) pager.appendChild(button(page.page - 1, "« Précédente"));
    var first = Math.max(1, page.page - 3);
    var last = Math.min(page.pageCount, page.page + 3);
    if (first > 1) { pager.appendChild(button(1, "1")); if (first > 2) pager.appendChild(el("span", { text: "…" })); }
    for (var number = first; number <= last; number++) pager.appendChild(button(number, String(number), number === page.page));
    if (last < page.pageCount) {
      if (last < page.pageCount - 1) pager.appendChild(el("span", { text: "…" }));
      pager.appendChild(button(page.pageCount, String(page.pageCount)));
    }
    if (page.page < page.pageCount) pager.appendChild(button(page.page + 1, "Suivante »"));
  }

  /**
   * Un tableau : titres des colonnes, puis cellules (texte ou élément) de chaque ligne. Chaque cellule porte le titre de
   * sa colonne, que style.css affiche sur un téléphone, où le ladder n'a plus de colonnes.
   */
  function table(className, columns, rows) {
    return el("table", { className: className }, [
      el("thead", {}, [el("tr", {}, columns.map(function (column) { return el("th", { text: column }); }))]),
      el("tbody", {}, rows.map(function (cells) {
        return el("tr", {}, cells.map(function (cell, index) {
          return el("td", { "data-label": columns[index] }, [cell]);
        }));
      }))]);
  }

  /** Un texte, avec le dessin du jeu à sa gauche. */
  /** Le nom d'une guilde, vers sa page ; sans lien si l'on ne sait pas de quel serveur elle est. */
  function guildLink(server, guild, name) {
    var shown = name || guild.name;
    return server ? el("a", { href: "/guilds/" + server.id + "/" + guild.id + "/" }, [shown]) : shown;
  }

  function color(rgb) {
    return "#" + ("00000" + rgb.toString(16)).slice(-6);
  }

  /** Une forme du client teinte de sa couleur ; style.css la découpe d'après --shape. */
  function shape(kind, id, rgb) {
    var node = el("span", { className: "emblem-" + kind });
    node.style.setProperty("--shape", 'url("/images/emblems/' + kind + "/" + id + '.webp")');
    node.style.backgroundColor = color(rgb);
    return node;
  }

  /** Le blason d'une guilde, dessiné comme en jeu : le symbole sur l'écu. */
  function emblem(drawn, className) {
    return el("span", { className: "emblem" + (className ? " " + className : ""), "aria-hidden": "true" }, [
      shape("back", drawn.background, drawn.backgroundColor), shape("up", drawn.symbol, drawn.symbolColor)]);
  }

  function pictured(image, node) {
    return el("span", { className: "pictured" }, [picture(image), node]);
  }

  /** Un personnage du serveur donné : son portrait, son nom (vers sa page, s'il ne l'a pas masquée) et sa guilde. */
  function character(who, server) {
    var name = el("strong", { text: who.name });
    return pictured("faces/" + who.breed + who.gender, el("span", { className: "character" }, [
      who.profile && server
        ? el("a", { href: "/characters/" + server.id + "/" + encodeURIComponent(who.name) + "/" }, [name]) : name,
      who.guild ? el("small", {}, [guildLink(server, who.guild)]) : null]));
  }

  /** Les boutons de choix du serveur, placés en tête de `parent` ; rien s'il n'y en a qu'un. */
  function serverPicker(parent, onChange) {
    return Promise.all([servers(), currentServer()]).then(function (results) {
      if (results[0].length < 2) return;
      var picker = el("div", { className: "server-picker", role: "group", "aria-label": "Serveur" });
      results[0].forEach(function (server) {
        var button = el("button", { type: "button", text: server.name, title: server.description,
          "aria-pressed": String(server.id === results[1].id) });
        button.addEventListener("click", function () {
          if (button.getAttribute("aria-pressed") === "true") return;
          remember(server.id);
          current = Promise.resolve(server);
          picker.querySelectorAll("button").forEach(function (other) {
            other.setAttribute("aria-pressed", String(other === button));
          });
          var search = new URLSearchParams(location.search);
          search.set("server", String(server.id));
          history.replaceState(null, "", location.pathname + "?" + search + location.hash);
          onChange(server);
        });
        picker.appendChild(button);
      });
      parent.insertBefore(picker, parent.firstChild);
    });
  }

  window.Alaxar = { el: el, number: number, picture: picture, servers: servers, currentServer: currentServer, choose: choose,
    gameApi: gameApi, serverPicker: serverPicker,
    read: read, clear: clear, renderPager: renderPager, table: table, pictured: pictured, character: character,
    sheetAddress: sheetAddress, guildLink: guildLink, emblem: emblem, color: color, GUILD_RANKS: GUILD_RANKS,
    BREEDS: ["", "Féca", "Osamodas", "Enutrof", "Sram", "Xélor", "Ecaflip", "Eniripsa", "Iop", "Crâ", "Sadida",
      "Sacrieur", "Pandawa"] };
})();
