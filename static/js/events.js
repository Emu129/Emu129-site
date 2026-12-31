// Almanax et événements, sur l'accueil et sur /events/. Les dates viennent du réglage de chaque serveur de jeu : un
// événement lancé ou coupé en jeu change ici sans toucher au site.
(function () {
  var root = document.querySelector("[data-events]");
  if (!root || !window.fetch) return;
  var el = Alaxar.el;
  var MONTHS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre",
    "novembre", "décembre"];
  // Le calendrier du client : les mois des Douze ont les mêmes jours que les nôtres, l'an 1 est notre an 1371.
  var MONTHS_OF_THE_TWELVE = ["Javian", "Flovor", "Martalo", "Aperirel", "Maisial", "Juinssidor", "Jouillier",
    "Fraouctor", "Septange", "Octolliard", "Novamaire", "Descendre"];
  var YEAR_OFFSET = 1370;
  var STORIES = {
    halloween: "Des monstres maudits prennent la place des monstres habituels, et leur malédiction donne leur "
      + "apparence à qui les bat. Porter un masque d'Halouine attire parfois un cadeau en fin de combat.",
    christmas: "Hector Nowel emmène les joueurs sur l'île de Nowel, et Félix Nowel leur confie des missions : reprendre "
      + "les caisses de cadeaux volées par des gardiens de donjon. Le Minotoboule rôde.",
    grozilla: "Des Krokilles mènent des groupes de monstres sur la presqu'île des Dragoeufs. Quand la dernière est détruite, "
      + "Grozilla et Grasmera s'éveillent ensemble, et le serveur annonce où.",
    valentine: "Ballotin le Bouftou prend la place des Bouftous. Qui le bat attrape la rosissure : du rose de la tête aux "
      + "pieds pendant quelques combats, et de la prospection en plus.",
  };

  /** Le jour en France, comme pour le serveur : { year, month (1 à 12), day }. */
  function today() {
    var parts = {};
    new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", year: "numeric", month: "numeric", day: "numeric" })
      .formatToParts(new Date()).forEach(function (part) { parts[part.type] = Number(part.value); });
    return parts;
  }

  function almanax(date) {
    return (date.day === 1 ? "1er" : date.day) + " " + MONTHS_OF_THE_TWELVE[date.month - 1] + " " + (date.year - YEAR_OFFSET);
  }

  function dayAndMonth(iso) {
    var parts = iso.split("-").map(Number);
    return (parts[2] === 1 ? "1er" : parts[2]) + " " + MONTHS[parts[1] - 1];
  }

  function fullDate(iso) {
    return dayAndMonth(iso) + " " + iso.slice(0, 4);
  }

  function when(event) {
    if (!event) return "n'a pas lieu";
    if (event.running) return event.until ? "en cours jusqu'au " + fullDate(event.until) : "en cours";
    var from = event.from.slice(0, 4) === event.until.slice(0, 4) ? dayAndMonth(event.from) : fullDate(event.from);
    return "du " + from + " au " + fullDate(event.until);
  }

  /** @returns {server, events} ; events est null si le serveur est arrêté ou trop ancien, et late dit lequel des deux */
  function ask(server) {
    return fetch("/api/servers/" + server.id + "/events", { headers: { Accept: "application/json" } })
      .then(function (response) {
        if (response.status === 404) return { server: server, events: null, late: true };
        if (!response.ok) throw new Error(String(response.status));
        return response.json().then(function (events) { return { server: server, events: events }; });
      }).catch(function () { return { server: server, events: null }; });
  }

  /** Chaque événement une seule fois, avec son état sur chaque serveur qui a répondu. */
  function merge(answers) {
    var found = {};
    answers.forEach(function (answer) {
      answer.events.forEach(function (event) { if (!found[event.key]) found[event.key] = event; });
    });
    return Object.keys(found).map(function (key) {
      var states = answers.map(function (answer) {
        var event = answer.events.filter(function (candidate) { return candidate.key === key; })[0];
        return { server: answer.server, event: event, text: when(event) };
      });
      return {
        key: key, event: found[key], states: states,
        running: states.some(function (state) { return state.event && state.event.running; }),
        same: states.every(function (state) { return state.text === states[0].text; }),
      };
    }).sort(function (a, b) {
      return b.running - a.running || String(a.event.from).localeCompare(String(b.event.from));
    });
  }

  /** L'état d'un événement : une phrase s'il est le même partout, sinon une par serveur. */
  function state(merged) {
    if (merged.same) return el("span", { className: merged.running ? "event-running" : null, text: merged.states[0].text });
    return el("ul", { className: "event-states" }, merged.states.map(function (each) {
      return el("li", { className: each.event && each.event.running ? "event-running" : null },
        [el("strong", { text: each.server.name }), " : " + each.text]);
    }));
  }

  function calendarDay(date) {
    return el("p", { className: "almanax" }, ["Nous sommes le ", el("strong", { text: almanax(date) }),
      " au calendrier des Douze."]);
  }

  function home(date, events) {
    root.appendChild(calendarDay(date));
    var running = events.filter(function (merged) { return merged.running; });
    var shown = running.length ? running : events.slice(0, 1);
    if (!shown.length) return;
    root.appendChild(el("ul", { className: "event-lines" }, shown.map(function (merged) {
      return el("li", {}, [running.length ? null : "Prochain événement : ",
        el("a", { href: "/events/#" + merged.key, text: merged.event.name }), merged.same ? ", " : " ", state(merged)]);
    })));
  }

  function links(section, found) {
    return el("ul", { className: "event-links" }, found.map(function (one) {
      return el("li", {}, [Alaxar.pictured(one.image, el("a", { href: "/encyclopedia/" + section + "/" + one.id + "/", text: one.name }))]);
    }));
  }

  function part(title, node) {
    return [el("h3", { text: title }), node];
  }

  function sheet(merged) {
    var event = merged.event;
    var nodes = [el("h2", { text: event.name }), el("div", { className: "event-when" }, [state(merged)]),
      STORIES[event.key] ? el("p", { text: STORIES[event.key] }) : null];
    if (event.visitors.length) {
      nodes = nodes.concat(part("Personnages de passage", el("ul", {}, event.visitors.map(function (visitor) {
        return el("li", { text: visitor.name + ", " + visitor.area + " [" + visitor.x + "," + visitor.y + "]" });
      }))));
    }
    if (event.monsters.length) nodes = nodes.concat(part("Monstres", links("monsters", event.monsters)));
    if (event.items.length) nodes = nodes.concat(part("Objets", links("items", event.items)));
    return el("section", { id: event.key, className: "event" }, nodes);
  }

  function calendar(date, events, answers) {
    root.appendChild(calendarDay(date));
    root.appendChild(el("ol", { className: "almanax-months" }, MONTHS_OF_THE_TWELVE.map(function (name, index) {
      return el("li", { className: index === date.month - 1 ? "current" : null },
        [el("strong", { text: name }), " ", el("span", { text: MONTHS[index] })]);
    })));
    var silent = answers.filter(function (answer) { return !answer.events; });
    if (!answers.length || silent.length === answers.length) {
      root.appendChild(el("p", { className: "account-message", text: silent.length && silent[0].late
        ? "Le calendrier des événements arrive avec la prochaine mise à jour du serveur."
        : "Les serveurs de jeu ne répondent pas : le calendrier des événements revient avec eux." }));
      return;
    }
    silent.forEach(function (answer) {
      root.appendChild(el("p", { className: "small", text: answer.server.name + " ne donne pas son calendrier pour l'instant." }));
    });
    events.forEach(function (merged) { root.appendChild(sheet(merged)); });
    if (!events.length) root.appendChild(el("p", { text: "Aucun événement n'est prévu." }));
    // La page était vide quand le navigateur a cherché l'ancre de l'adresse.
    var wanted = location.hash && document.getElementById(location.hash.slice(1));
    if (wanted && wanted.scrollIntoView) wanted.scrollIntoView();
  }

  Alaxar.servers().then(function (servers) { return Promise.all(servers.map(ask)); }).then(function (answers) {
    var events = merge(answers.filter(function (answer) { return answer.events; }));
    Alaxar.clear(root);
    if (root.getAttribute("data-events") === "home") home(today(), events);
    else calendar(today(), events, answers);
  });
})();
