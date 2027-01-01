// La partie « Bots » de la page Administration : combien ils sont, où, à quoi ils s'occupent, et tout ce qui se règle.
// account.js lui prête de quoi parler au serveur choisi. Les données reçues ne passent jamais par innerHTML.
(function () {
  var el = Alaxar.el;
  var REFRESH_MS = 10000;
  var MAX_WEIGHT = 100;
  // Des journées toutes faites : la part du nombre voulu, heure par heure.
  var DAYS = [
    ["Toute la journée", function () { return 100; }],
    ["Comme un vrai serveur", function (hour) {
      return hour < 2 ? 40 : hour < 8 ? 10 : hour < 12 ? 30 : hour < 17 ? 60 : hour < 23 ? 100 : 70;
    }],
    ["Le soir seulement", function (hour) { return hour >= 18 && hour < 24 ? 100 : 0; }],
  ];

  // Les colonnes de la liste : leur titre, ce qu'elles affichent, et de quoi les trier si ce n'est pas ce texte.
  var COLUMNS = [
    { title: "Nom", show: function (bot) { return bot.name; } },
    { title: "Classe", show: function (bot) { return Alaxar.BREEDS[bot.breed] || "?"; } },
    { title: "Niveau", show: function (bot) { return bot.level; }, compare: function (a, b) { return a.level - b.level; } },
    { title: "Zone", show: function (bot) { return bot.zone; } },
    { title: "Position", show: function (bot) { return bot.x + "," + bot.y; },
      compare: function (a, b) { return a.x - b.x || a.y - b.y; } },
    { title: "Activité", show: function (bot) { return bot.fighting ? "En combat" : bot.activity; } },
  ];
  var PACE = { title: "Rythme", show: function (bot) { return bot.pace; } };

  function compareTexts(a, b) {
    return String(a).localeCompare(String(b), "fr");
  }

  /** Les bots dans l'ordre d'une colonne ; à égalité, toujours par nom. */
  function sorted(bots, column, descending) {
    return bots.slice().sort(function (a, b) {
      var order = column.compare ? column.compare(a, b) : compareTexts(column.show(a), column.show(b));
      return (descending ? -order : order) || compareTexts(a.name, b.name);
    });
  }

  function numberField(label, name, min, max, value) {
    return el("label", {}, [label, el("input", { type: "number", name: name, min: min, max: max, value: String(value),
      required: true })]);
  }

  function stallsField(modes, chosen) {
    var select = el("select", { name: "stalls" }, modes.map(function (mode) {
      return el("option", { value: mode.id, text: mode.label });
    }));
    select.value = chosen;
    return select;
  }

  /** Une phrase par ligne. */
  function phrasesField(topic, phrases) {
    var area = el("textarea", { name: "phrases." + topic.id, rows: "5" });
    area.value = (phrases || []).join("\n");
    return el("label", {}, [topic.label, area]);
  }

  function checkbox(label, name, value, checked) {
    var input = el("input", { type: "checkbox", name: name, value: value });
    input.checked = checked;
    return el("label", { className: "bots-check" }, [input, label]);
  }

  function group(title, help, fields, className) {
    return el("fieldset", { className: "bots-group" }, [
      el("legend", { text: title }),
      help ? el("p", { className: "small", text: help }) : null,
      el("div", { className: className || "bots-fields" }, fields)]);
  }

  function weights(prefix, choices, chosen) {
    return choices.map(function (choice) {
      return numberField(choice.label, prefix + choice.id, 0, MAX_WEIGHT, chosen[choice.id] || 0);
    });
  }

  /**
   * @param root  l'élément à remplir
   * @param tools gameApi(method, path, body), say(text, isError), errorText(result) et confirmButton(label, question,
   *              onConfirm) de la page
   * @returns { load } : relit tout, sur le serveur choisi
   */
  function setUp(root, tools) {
    var state = null;
    // Change à chaque lecture complète : la réponse tardive d'un autre serveur est ignorée.
    var generation = 0;
    // Le tri choisi survit à la relecture de la liste, toutes les dix secondes.
    var sort = { title: COLUMNS[0].title, descending: false };
    var statusBox = el("div", { "data-bots-status": true });
    var formBox = el("div", { "data-bots-settings": true });
    root.appendChild(statusBox);
    root.appendChild(formBox);
    var watchBox = el("div", {});
    root.insertBefore(watchBox, formBox);
    var watch = AlaxarBotWatch.setUp(watchBox, tools);

    function send(path, body, success) {
      return tools.gameApi("POST", "/admin/bots" + path, body).then(function (result) {
        tools.say(result.ok ? success : tools.errorText(result), !result.ok);
        return result.ok ? refresh() : null;
      });
    }

    function switchButton() {
      var on = state.settings.enabled;
      var element = el("button", { type: "button", className: "button" + (on ? " button-secondary" : ""),
        "data-bots-switch": true, text: on ? "Tout couper" : "Allumer les bots" });
      element.addEventListener("click", function () {
        element.disabled = true;
        send("/switch", { enabled: !on }, on ? "Les bots sont coupés : ils quittent le jeu tout de suite."
          : "Les bots sont allumés : ils arrivent peu à peu.").then(function () { element.disabled = false; });
      });
      return element;
    }

    function renewButton() {
      return tools.confirmButton("Repartir de zéro", "Oublier tous les bots ?", function () {
        send("/renew", undefined, "Les anciens bots sont oubliés, avec ce qu'ils possédaient : de nouveaux arrivent.");
      });
    }

    function journalButton(name) {
      var element = el("button", { type: "button", className: "button button-small button-secondary", text: "Voir" });
      element.addEventListener("click", function () { watch.showJournal(name); });
      return element;
    }

    function shares(title, list) {
      return el("div", {}, [el("h3", { text: title }), el("ul", { className: "account-facts" },
        list.map(function (share) {
          return el("li", {}, [el("span", { text: share.label }), " ", el("strong", { text: Alaxar.number(share.bots) })]);
        }))]);
    }

    /** La liste des bots ; cliquer sur le titre d'une colonne la trie, cliquer encore inverse l'ordre. */
    function botList(bots, paced, watching) {
      var columns = paced ? COLUMNS.concat([PACE]) : COLUMNS;
      var titles = columns.map(function (column) { return column.title; });
      var table = Alaxar.table("bots-list", titles.concat(watching ? ["Journal"] : []), bots.map(function (bot) {
        return columns.map(function (column) { return column.show(bot); }).concat(watching ? [journalButton(bot.name)] : []);
      }));
      var body = table.querySelector("tbody");
      var rows = Array.prototype.slice.call(body.children);
      var headers = Array.prototype.slice.call(table.querySelectorAll("th"), 0, columns.length);

      function applySort() {
        // Un autre serveur peut ne pas avoir la colonne choisie.
        var index = Math.max(0, titles.indexOf(sort.title));
        headers.forEach(function (header, position) {
          if (position === index) header.setAttribute("aria-sort", sort.descending ? "descending" : "ascending");
          else header.removeAttribute("aria-sort");
        });
        // Les lignes sont déplacées, pas refaites : le tableau garde son défilement.
        sorted(bots, columns[index], sort.descending).forEach(function (bot) { body.appendChild(rows[bots.indexOf(bot)]); });
      }

      headers.forEach(function (header, index) {
        var button = el("button", { type: "button", className: "sort-button", "data-sort": titles[index], text: titles[index] });
        button.addEventListener("click", function () {
          sort = { title: titles[index], descending: header.getAttribute("aria-sort") === "ascending" };
          applySort();
        });
        Alaxar.clear(header);
        header.appendChild(button);
      });
      applySort();
      return table;
    }

    function renderStatus() {
      var status = state.status;
      var opened = statusBox.querySelector("details");
      var wasOpen = !!opened && opened.open;
      var focused = statusBox.contains(document.activeElement) && document.activeElement.getAttribute("data-sort");
      Alaxar.clear(statusBox);
      statusBox.appendChild(el("div", { className: "bots-summary" }, [
        el("p", {}, [
          el("strong", { text: state.settings.enabled ? "Allumés" : "Coupés" }), " : ",
          Alaxar.number(status.online) + " bot" + (status.online > 1 ? "s" : "") + " en jeu sur "
            + Alaxar.number(status.target) + " voulu" + (status.target > 1 ? "s" : "") + " à cette heure, pour "
            + Alaxar.number(status.realPlayers) + " vrai" + (status.realPlayers > 1 ? "s" : "") + " joueur"
            + (status.realPlayers > 1 ? "s" : "") + "."
            // Un serveur plus ancien ne garde pas de population.
            + (status.population ? " Ils se relaient parmi " + Alaxar.number(status.population) + " habitué"
              + (status.population > 1 ? "s" : "") + ", qui possèdent " + Alaxar.number(status.kamas) + " kamas à eux tous. "
              + "Achats du jour : " + Alaxar.number(status.purchasesToday) + "." : "")]),
        el("div", { className: "bots-days" }, [switchButton(), status.population ? renewButton() : null])]));
      if (!status.bots.length) return;
      statusBox.appendChild(el("div", { className: "bots-shares" },
        [shares("Par zone", status.zones), shares("Par activité", status.activities),
          // Un serveur plus ancien ne compte pas les niveaux.
          status.levels ? shares("Par niveau, habitués compris", status.levels.map(function (range) {
            return { label: "Niveaux " + range.from + " à " + Math.min(range.from + 9, 200), bots: range.bots };
          })) : null].filter(Boolean)));
      // Ni leur rythme de jeu.
      var paced = !!status.bots[0].pace;
      var details = el("details", { className: "admin-guild" }, [
        el("summary", { text: "Les bots en jeu" }),
        el("div", { className: "table-scroll" }, [
          botList(status.bots, paced, state.settings.watching)])]);
      details.open = wasOpen;
      statusBox.appendChild(details);
      var button = focused && details.querySelector('[data-sort="' + focused + '"]');
      if (button) button.focus({ preventScroll: true });
    }

    function renderForm() {
      var settings = state.settings;
      var options = state.options;
      var mode = el("select", { name: "mode" }, [
        el("option", { value: "FIXED", text: "Nombre fixe" }),
        el("option", { value: "RATIO", text: "Proportion" })]);
      mode.value = settings.mode;
      var count = numberField("Nombre de bots", "count", 0, options.maxBots, settings.count);
      var percent = numberField("Bots pour 100 vrais joueurs", "percent", 0, options.maxPercent, settings.percent);
      function showMode() {
        count.hidden = mode.value !== "FIXED";
        percent.hidden = mode.value !== "RATIO";
      }
      mode.addEventListener("change", showMode);
      showMode();

      var hours = settings.hours.map(function (share, hour) {
        return numberField(hour + " h", "hour" + hour, 0, 100, share);
      });
      var days = DAYS.map(function (day) {
        var element = el("button", { type: "button", className: "button button-small button-secondary", text: day[0] });
        element.addEventListener("click", function () {
          hours.forEach(function (label, hour) { label.querySelector("input").value = String(day[1](hour)); });
        });
        return element;
      });

      var form = el("form", { className: "bots-form", "data-form": "bots" }, [
        group("Combien", null, [el("label", {}, ["Façon de compter", mode]), count, percent,
          numberField("Jamais plus de", "cap", 0, options.maxBots, settings.cap)]),
        group("À quelle heure", "La part de ce nombre à chaque heure, en %. 0 : aucun bot.",
          [el("div", { className: "bots-days" }, days), el("div", { className: "bots-hours" }, hours)], "bots-day"),
        group("Où", "Plus le poids est grand, plus il y a de bots. 0 : aucun.",
          weights("zone.", options.zones, settings.zones)),
        group("Ce qu'ils font", "Même principe : un poids par activité.",
          weights("activity.", options.activities, settings.activities)),
        group("Se battre avec les joueurs", "Les chances qu'un bot au repos sur la carte vienne aider un joueur de son niveau "
          + "contre des monstres, en %. 0 : jamais. Deux bots au plus, et jamais si le combat est fermé ou réservé à son groupe."
          // Un serveur plus ancien ne fait pas cette différence, et ses bots se battent seuls.
          + (settings.groupPercent === undefined ? "" : " Si le joueur demande de l'aide, ils viennent à coup sûr, jusqu'à quatre et "
            + "depuis les cartes voisines."),
          [numberField("Venir aider", "helpPercent", 0, 100, settings.helpPercent)]),
        settings.groupPercent === undefined ? null : group("Se battre entre bots", "Les chances qu'un bot qui se bat suive un "
          + "autre bot de son niveau et rejoigne ses combats, en %. À trois au plus, contre des monstres plus forts ; il reste "
          + "toujours une place pour un joueur. 0 : chacun pour soi.",
          [numberField("Jouer en bande", "groupPercent", 0, 100, settings.groupPercent)]),
        settings.followers === undefined ? null : group("Suivre un joueur", "Un joueur les appelle dans le tchat : « venez », "
          + "« suivez-moi » ou « venez 2 ». Ceux de son niveau arrivent sur sa carte, le suivent en plein air et se battent avec lui "
          + "pendant une demi-heure, ou jusqu'à « partez ». Invités dans son groupe, ils le suivent aussi en donjon. "
          + "À 0, ils n'écoutent personne.",
          [numberField("Bots par joueur", "followers", 0, options.maxFollowers, settings.followers)]),
        // Seul un serveur de saison a une tour.
        options.tower ? group(options.tower, "La part des bots qui montent à la tour, en %. Ils y livrent les combats des étages que "
          + "les joueurs ont ouverts, à trois ou aux côtés d'un joueur, et ne cherchent jamais les clés. 0 : aucun.",
          [numberField("Bots à la tour", "towerPercent", 0, 100, settings.towerPercent)]) : null,
        group("Hôtel de vente", "Les bots vendent leur butin et achètent de quoi s'équiper et manger, avec les kamas qu'ils "
          + "ont gagnés. Le nombre d'achats vaut pour tous les bots, par jour.", [
          checkbox("Vendre", "selling", "1", settings.selling), checkbox("Acheter", "buying", "1", settings.buying),
          numberField("Achats par jour", "dailyPurchases", 0, 5000, settings.dailyPurchases)]),
        // Un serveur plus ancien n'a pas de bots marchands.
        options.stalls ? group("Étals des marchands", "Les bots d'activité Marchand s'installent près des zaaps d'Astrub, de Bonta "
          + "et de Brâkmar, deux au plus par carte. Ils laissent la place aux vrais marchands.",
          [el("label", {}, ["Leurs étals", stallsField(options.stalls, settings.stalls)])], "bots-stalls") : null,
        // Un serveur plus ancien ne les fait pas parler.
        options.topics ? group("Ce qu'ils disent", "Seulement si un vrai joueur peut les lire. 0 message : ils se taisent. Une phrase "
          + "par ligne, sans lien. {item} et {price} sont remplacés par un lot qu'ils ont vraiment en vente, {level} par leur "
          + "niveau, {zone} par leur zone et {role} par leur rôle.",
          [numberField("Messages par heure, au plus", "messagesPerHour", 0, 600, settings.messagesPerHour),
            el("div", { className: "bots-phrases" }, options.topics.map(function (topic) {
              return phrasesField(topic, settings.phrases[topic.id]);
            }))], "bots-talk") : null,
        group("Qui ils sont", null, [numberField("Niveau le plus bas", "minLevel", 1, 200, settings.minLevel),
          numberField(options.maxExperience ? "Niveau où ils cessent de monter" : "Niveau le plus haut", "maxLevel", 1, 200,
            settings.maxLevel)]),
        options.maxExperience ? el("p", { className: "small", role: "status", "data-bots-stuck": "" }) : null,
        // Un serveur plus ancien les crée à leur niveau définitif.
        options.maxExperience ? group("Leur progression", "Les nouveaux bots débutent au niveau le plus bas et montent en se "
          + "battant, chacun à son rythme ; décoché, ils arrivent à un niveau au hasard. La vitesse se compare à celle d'un joueur : "
          + "100 pour la même expérience, 50 pour la moitié. Les bots déjà connus "
          + "gardent leur niveau." + (settings.geared === undefined ? "" : " Sans équipement donné, ils arrivent sans rien et portent ce "
          + "qu'ils gagnent en combat, fabriquent ou achètent."), [
          checkbox("Débuter au niveau le plus bas", "fromStart", "1", settings.fromStart),
          numberField("Vitesse d'expérience, en %", "experiencePercent", options.minExperience, options.maxExperience,
            settings.experiencePercent),
          // Un serveur plus ancien leur donne toujours un équipement.
          settings.geared === undefined ? null : checkbox("Leur donner un équipement de leur niveau", "geared", "1",
            settings.geared),
        ].filter(Boolean)) : null,
        group("Classes", null, Alaxar.BREEDS.map(function (name, id) {
          return id ? checkbox(name, "breed", id, settings.breeds.indexOf(id) >= 0) : null;
        }), "bots-checks"),
        // Un serveur plus ancien ne les surveille pas.
        options.maxJournal ? group("Chercher les bugs", "Surveiller tient le journal de chaque bot en jeu et relève ce qui cloche : bot "
          + "coincé, combat figé, sort sans effet, PNJ muet, erreur du serveur. Signaler ouvre en plus un ticket Jira pour chaque "
          + "nouvelle anomalie." + (options.canReport ? "" : " Ce serveur n'a pas encore de jeton Jira : rien ne partira."), [
          checkbox("Surveiller", "watching", "1", settings.watching),
          numberField("Actions gardées par bot", "journalSize", options.minJournal, options.maxJournal, settings.journalSize),
          checkbox("Signaler dans Jira", "reporting", "1", settings.reporting),
          numberField("Tickets par jour, au plus", "dailyReports", 0, options.maxDailyReports, settings.dailyReports)]) : null,
        checkbox("Les compter parmi les joueurs en ligne du site", "countedOnline", "1", settings.countedOnline),
        el("button", { className: "button", type: "submit", text: "Enregistrer les réglages" })]);
      form.addEventListener("submit", function (event) {
        event.preventDefault();
        var submit = form.querySelector("[type=submit]");
        submit.disabled = true;
        send("", values(form), "Réglages des bots enregistrés : ils s'appliquent dans la minute.").then(function () {
          submit.disabled = false;
        });
      });
      form.addEventListener("input", function () { warnIfStuck(form); });
      warnIfStuck(form);
      Alaxar.clear(formBox);
      formBox.appendChild(form);
    }

    /** Un plafond égal au niveau de départ leur interdit toute expérience (EMU129-452). */
    function warnIfStuck(form) {
      var warning = form.querySelector("[data-bots-stuck]");
      if (!warning) return;
      var ceiling = Number(form.elements.maxLevel.value);
      warning.hidden = ceiling > Number(form.elements.minLevel.value);
      warning.textContent = warning.hidden ? "" : "Attention : avec ces niveaux, les bots ne gagnent aucune expérience. "
        + "Pour qu'ils progressent, choisis un niveau d'arrêt plus haut, 200 par exemple.";
    }

    function values(form) {
      function read(name) { return Number(form.elements[name].value); }
      function readWeights(prefix, choices) {
        var picked = {};
        choices.forEach(function (choice) { picked[choice.id] = read(prefix + choice.id); });
        return picked;
      }
      var chosen = {
        // L'interrupteur se change avec son bouton ; enregistrer les réglages le laisse comme il est.
        enabled: state.settings.enabled,
        mode: form.elements.mode.value, count: read("count"), percent: read("percent"), cap: read("cap"),
        hours: state.settings.hours.map(function (share, hour) { return read("hour" + hour); }),
        zones: readWeights("zone.", state.options.zones),
        activities: readWeights("activity.", state.options.activities),
        minLevel: read("minLevel"), maxLevel: read("maxLevel"), helpPercent: read("helpPercent"),
        selling: form.elements.selling.checked, buying: form.elements.buying.checked,
        dailyPurchases: read("dailyPurchases"),
        breeds: Array.prototype.map.call(form.querySelectorAll("[name=breed]:checked"), function (input) {
          return Number(input.value);
        }),
        countedOnline: form.elements.countedOnline.checked,
      };
      if (state.options.maxJournal) {
        chosen.watching = form.elements.watching.checked;
        chosen.journalSize = read("journalSize");
        chosen.reporting = form.elements.reporting.checked;
        chosen.dailyReports = read("dailyReports");
      }
      if (state.options.maxExperience) {
        chosen.fromStart = form.elements.fromStart.checked;
        chosen.experiencePercent = read("experiencePercent");
      }
      if (form.elements.geared) chosen.geared = form.elements.geared.checked;
      if (form.elements.towerPercent) chosen.towerPercent = read("towerPercent");
      if (form.elements.groupPercent) chosen.groupPercent = read("groupPercent");
      if (form.elements.followers) chosen.followers = read("followers");
      if (state.options.stalls) chosen.stalls = form.elements.stalls.value;
      if (state.options.topics) {
        chosen.messagesPerHour = read("messagesPerHour");
        chosen.phrases = {};
        state.options.topics.forEach(function (topic) {
          chosen.phrases[topic.id] = form.elements["phrases." + topic.id].value.split("\n");
        });
      }
      return chosen;
    }

    /** Relit où en sont les bots, sans toucher aux réglages en cours de saisie. */
    function refresh() {
      var asked = generation;
      return tools.gameApi("GET", "/admin/bots").then(function (result) {
        if (asked !== generation || !result.ok || !state) return;
        state = result.data;
        renderStatus();
      });
    }

    function load() {
      var asked = ++generation;
      state = null;
      Alaxar.clear(statusBox);
      Alaxar.clear(formBox);
      watch.clear();
      return tools.gameApi("GET", "/admin/bots").then(function (result) {
        if (asked !== generation) return;
        if (!result.ok) {
          statusBox.appendChild(el("p", { className: "small", text: result.status === 404
            ? "Ce serveur de jeu ne connaît pas encore les bots." : tools.errorText(result) }));
          return;
        }
        state = result.data;
        renderStatus();
        renderForm();
        // Un serveur plus ancien n'a pas cette liste.
        if (state.options.maxJournal) watch.load();
      });
    }

    setInterval(function () { if (state && !document.hidden) refresh(); }, REFRESH_MS);
    return { load: load };
  }

  window.AlaxarBots = { setUp: setUp };
})();
