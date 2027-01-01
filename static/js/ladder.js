// Ladder : personnages, guildes, métiers et succès du serveur choisi, lus sur son API publique (/api/ladder/).
(function () {
  var root = document.querySelector("[data-ladder]");
  if (!root || !window.fetch) return;
  var el = Alaxar.el;
  var number = Alaxar.number;
  var tabs = document.querySelectorAll("[data-view]");

  var params = new URLSearchParams(location.search);
  var state = {
    view: params.get("view") || "characters",
    breed: Number(params.get("breed")) || 0,
    job: Number(params.get("job")) || 0,
    page: Number(params.get("page")) || 1,
    bots: params.get("bots") === "true",
  };
  if (!Array.prototype.some.call(tabs, function (tab) { return tab.getAttribute("data-view") === state.view; })) {
    state.view = "characters";
  }

  function rank(entry) {
    return el("span", { className: "rank" + (entry.rank <= 3 ? " rank-" + entry.rank : ""), text: String(entry.rank) });
  }

  function breed(who) {
    return Alaxar.BREEDS[who.breed] || "";
  }

  function guild(entry) {
    return el("span", { className: "pictured" }, [Alaxar.emblem(entry.emblem, "emblem-small"),
      Alaxar.guildLink(server, entry, el("strong", { text: entry.name }))]);
  }

  function withBots() {
    return state.bots ? "&bots=true" : "";
  }

  var VIEWS = {
    characters: {
      path: function () { return "/ladder/characters?breed=" + state.breed + "&page=" + state.page + withBots(); },
      columns: ["Rang", "Personnage", "Classe", "Niveau", "Expérience"],
      row: function (entry) {
        return [rank(entry), who(entry.character), breed(entry.character), String(entry.character.level),
          number(entry.experience)];
      },
    },
    guilds: {
      path: function () { return "/ladder/guilds?page=" + state.page; },
      columns: ["Rang", "Guilde", "Niveau", "Expérience", "Membres"],
      row: function (entry) {
        return [rank(entry), guild(entry), String(entry.level), number(entry.experience),
          String(entry.members)];
      },
    },
    jobs: {
      path: function () { return "/ladder/jobs/" + state.job + "?page=" + state.page + withBots(); },
      columns: ["Rang", "Personnage", "Classe", "Niveau du métier", "Expérience"],
      row: function (entry) {
        return [rank(entry), who(entry.character), breed(entry.character), String(entry.level), number(entry.experience)];
      },
    },
    achievements: {
      path: function () { return "/ladder/achievements?page=" + state.page; },
      columns: ["Rang", "Personnage", "Classe", "Points", "Succès"],
      row: function (entry) {
        return [rank(entry), who(entry.character), breed(entry.character), number(entry.points), String(entry.achievements)];
      },
    },
  };

  var server;
  function who(character) {
    return Alaxar.character(character, server);
  }

  function failure() {
    Alaxar.clear(root);
    root.appendChild(el("p", { className: "account-message account-error",
      text: "Le serveur de jeu ne répond pas : le ladder revient dès qu'il redémarre." }));
  }

  /** L'adresse dit ce qu'on regarde, pour pouvoir la partager. */
  function remember() {
    var search = new URLSearchParams();
    var server = new URLSearchParams(location.search).get("server");
    if (server) search.set("server", server);
    if (state.view !== "characters") search.set("view", state.view);
    if (state.view === "characters" && state.breed) search.set("breed", state.breed);
    if (state.view === "jobs" && state.job) search.set("job", state.job);
    if (state.bots) search.set("bots", "true");
    if (state.page > 1) search.set("page", state.page);
    var text = search.toString();
    history.replaceState(null, "", location.pathname + (text ? "?" + text : ""));
  }

  function select(label, options, selected, onChange) {
    var node = el("select", { "aria-label": label }, options.map(function (option) {
      return el("option", { value: String(option.value), text: option.text, selected: option.value === selected });
    }));
    node.addEventListener("change", function () {
      state.page = 1;
      onChange(Number(node.value));
      load();
    });
    return el("form", { className: "encyclopedia-search" }, [node]);
  }

  /** Le choix de la classe ou du métier, au-dessus du classement. */
  function filter() {
    if (state.view === "characters") {
      return Promise.resolve(select("Classe", Alaxar.BREEDS.map(function (name, id) {
        return { value: id, text: name || "Toutes les classes" };
      }), state.breed, function (value) { state.breed = value; }));
    }
    if (state.view !== "jobs") return Promise.resolve(null);
    return Alaxar.read("/ladder/jobs" + (state.bots ? "?bots=true" : "")).then(function (jobs) {
      if (!jobs.some(function (job) { return job.id === state.job; })) {
        var most = jobs.slice().sort(function (a, b) { return b.practitioners - a.practitioners; })[0];
        state.job = most ? most.id : 0;
      }
      return select("Métier", jobs.map(function (job) {
        return { value: job.id, text: job.name + " (" + job.practitioners + ")" };
      }), state.job, function (value) { state.job = value; });
    });
  }

  /** Caché tant que le serveur ne dit pas que ce classement a des bots : un serveur plus ancien n'en parle pas. */
  function botToggle() {
    var input = el("input", { type: "checkbox", role: "switch", checked: state.bots });
    input.addEventListener("change", function () {
      state.bots = input.checked;
      state.page = 1;
      // Le nombre de personnes de chaque métier change aussi.
      if (state.view === "jobs") show(true);
      else load();
    });
    return el("label", { className: "ladder-bots", hidden: true }, [input, "Afficher les bots"]);
  }

  var toggle;
  var results;
  var request = 0;

  function load(refocus) {
    var view = VIEWS[state.view];
    var own = ++request;
    remember();
    Alaxar.read(view.path()).then(function (page) {
      if (own !== request) return;
      // Un serveur Emu129 plus ancien que cette page n'a pas encore de classement.
      if (page.notFound) return failure();
      state.page = page.page;
      toggle.hidden = !page.hasBots;
      if (refocus && page.hasBots) toggle.firstChild.focus();
      Alaxar.clear(results);
      if (!page.total) {
        results.appendChild(el("p", { text: "Personne pour l'instant : la première place est à prendre." }));
        return;
      }
      results.appendChild(el("div", { className: "table-scroll" }, [
        Alaxar.table("encyclopedia-list ladder-list", view.columns, page.results.map(view.row))]));
      var pager = el("nav", { className: "encyclopedia-pager", "aria-label": "Pages" });
      Alaxar.renderPager(pager, page, function (target) {
        state.page = target;
        load();
        root.scrollIntoView({ behavior: "smooth", block: "start" });
      });
      results.appendChild(pager);
    }).catch(failure);
  }

  /** @param refocus rend le clavier à l'interrupteur, que cet affichage remplace */
  function show(refocus) {
    tabs.forEach(function (tab) { tab.classList.toggle("active", tab.getAttribute("data-view") === state.view); });
    var own = ++request;
    Promise.all([filter(), Alaxar.currentServer()]).then(function (ready) {
      if (own !== request) return;
      var form = ready[0];
      server = ready[1];
      Alaxar.clear(root);
      toggle = botToggle();
      if (form) {
        form.appendChild(toggle);
        root.appendChild(form);
      }
      results = el("div");
      root.appendChild(results);
      load(refocus);
    }).catch(failure);
  }

  tabs.forEach(function (tab) {
    tab.addEventListener("click", function (event) {
      if (event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      state.view = tab.getAttribute("data-view");
      state.page = 1;
      show();
    });
  });

  Alaxar.serverPicker(root.parentNode, function () { state.page = 1; show(); }).then(function () { show(); });
})();
