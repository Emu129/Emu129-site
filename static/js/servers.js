// État des serveurs de jeu (colonne et accueil) : en ligne ou non, et combien de joueurs. Relu chaque minute.
(function () {
  var REFRESH = 60000;
  var lists = document.querySelectorAll("[data-server-status]");
  if (!lists.length || !window.fetch) return;
  var el = Alaxar.el;

  /** @returns le nombre de joueurs, null si le serveur ne le donne pas (plus ancien), refusé s'il est arrêté */
  function players(server) {
    return fetch("/api/servers/" + server.id + "/status", { headers: { Accept: "application/json" } })
      .then(function (response) {
        if (response.status === 404) return null;
        if (!response.ok) throw new Error(String(response.status));
        return response.json().then(function (status) { return status.players; });
      });
  }

  function entry(name, online, text) {
    return el("li", { className: online ? "online" : "offline" }, [el("strong", { text: name }), " ",
      el("span", { text: text })]);
  }

  function describe(server) {
    return players(server).then(function (count) {
      return entry(server.name, true, count === null ? "en ligne"
        : count === 0 ? "en ligne, personne en jeu" : count === 1 ? "1 joueur en ligne" : count + " joueurs en ligne");
    }, function () { return entry(server.name, false, "hors ligne"); });
  }

  function show(entries) {
    lists.forEach(function (list) {
      Alaxar.clear(list);
      entries.forEach(function (item) { list.appendChild(item.cloneNode(true)); });
      list.hidden = false;
    });
  }

  function refresh() {
    Alaxar.servers().then(function (servers) {
      return servers.length ? Promise.all(servers.map(describe)) : [entry("Serveurs de jeu", false, "hors ligne")];
    }).then(show);
  }

  refresh();
  setInterval(function () { if (!document.hidden) refresh(); }, REFRESH);
})();
