// Ce que partagent les pages qui lisent l'API du serveur : création d'éléments, et choix du serveur de jeu. Avec un
// seul serveur (ou un serveur Emu129 qui n'annonce pas sa liste), aucun choix n'apparaît.
(function () {
  var STORAGE_KEY = "alaxar.server";
  var NO_PICTURE = "/img/no-picture.svg";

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
    }
    return list;
  }

  /** Le serveur demandé par l'adresse (?server=643), sinon le dernier choisi, sinon le premier. */
  function choose(found, search, last) {
    var asked = Number(new URLSearchParams(search).get("server"));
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
    BREEDS: ["", "Féca", "Osamodas", "Enutrof", "Sram", "Xélor", "Ecaflip", "Eniripsa", "Iop", "Crâ", "Sadida",
      "Sacrieur", "Pandawa"] };
})();
