// Ce que les bots relèvent : la liste des anomalies, et le journal d'un bot en jeu. Montré par admin-bots.js.
// Les données reçues ne passent jamais par innerHTML.
(function () {
  var el = Alaxar.el;

  function moment(iso) {
    return new Date(iso).toLocaleString("fr-FR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
  }

  function clock(iso) {
    return new Date(iso).toLocaleTimeString("fr-FR");
  }

  /**
   * @param root  l'élément à remplir
   * @param tools ceux de la page, voir admin-bots.js
   * @returns { load, clear, showJournal(name) }
   */
  function setUp(root, tools) {
    // Change à chaque effacement : la réponse tardive d'un autre serveur est ignorée.
    var generation = 0;
    var anomaliesBox = el("div", { "data-bots-anomalies": true });
    var journalBox = el("div", { "data-bots-journal": true });
    root.appendChild(journalBox);
    root.appendChild(anomaliesBox);

    function read(path, show) {
      var asked = generation;
      return tools.gameApi("GET", "/admin/bots" + path).then(function (result) {
        if (asked !== generation) return;
        if (result.ok) show(result.data);
        else tools.say(tools.errorText(result), true);
      });
    }

    function button(text, onClick) {
      var element = el("button", { type: "button", className: "button button-small button-secondary", text: text });
      element.addEventListener("click", onClick);
      return element;
    }

    function forget() {
      tools.gameApi("POST", "/admin/bots/anomalies/forget").then(function (result) {
        tools.say(result.ok ? "La liste des anomalies est vide." : tools.errorText(result), !result.ok);
        return result.ok ? load() : null;
      });
    }

    function renderAnomaly(anomaly) {
      return el("details", { className: "admin-guild" }, [
        el("summary", {}, [el("strong", { text: anomaly.kind }), " : " + anomaly.summary]),
        el("p", { className: "small", text: "Vu " + Alaxar.number(anomaly.occurrences) + " fois, du "
          + moment(anomaly.firstSeen) + " au " + moment(anomaly.lastSeen) + ". "
          + (anomaly.ticket ? "Ticket " + anomaly.ticket + "." : "Pas de ticket.") }),
        anomaly.journal ? el("pre", { className: "bots-journal", text: anomaly.journal }) : null]);
    }

    function renderAnomalies(anomalies) {
      Alaxar.clear(anomaliesBox);
      anomaliesBox.appendChild(el("h3", { text: "Anomalies relevées" }));
      anomaliesBox.appendChild(el("div", { className: "bots-days" }, [button("Relire", load),
        anomalies.length ? tools.confirmButton("Vider la liste", "Oublier ces anomalies ?", forget) : null]));
      if (!anomalies.length) {
        anomaliesBox.appendChild(el("p", { className: "small", text: "Rien pour l'instant." }));
      }
      anomalies.forEach(function (anomaly) { anomaliesBox.appendChild(renderAnomaly(anomaly)); });
    }

    function load() {
      return read("/anomalies", renderAnomalies);
    }

    function showJournal(name) {
      return read("/journal?name=" + encodeURIComponent(name), function (actions) {
        Alaxar.clear(journalBox);
        journalBox.appendChild(el("h3", { text: "Journal de " + name }));
        journalBox.appendChild(el("div", { className: "bots-days" }, [
          button("Relire", function () { showJournal(name); }),
          button("Fermer", function () { Alaxar.clear(journalBox); })]));
        journalBox.appendChild(actions.length ? el("pre", { className: "bots-journal", text: actions.map(function (action) {
          return clock(action.at) + "  carte " + action.map + " cellule " + action.cell + "  " + action.kind
            + (action.target ? " " + action.target : "") + " : " + action.result;
        }).reverse().join("\n") }) : el("p", { className: "small", text: "Rien de noté : ce bot a quitté le jeu, ou la "
          + "surveillance vient de commencer." }));
        journalBox.scrollIntoView({ block: "nearest" });
      });
    }

    function clear() {
      generation++;
      Alaxar.clear(anomaliesBox);
      Alaxar.clear(journalBox);
    }

    return { load: load, clear: clear, showJournal: showJournal };
  }

  window.AlaxarBotWatch = { setUp: setUp };
})();
