// Filtre des tableaux de commandes du wiki : un champ de recherche au-dessus de chaque page qui en contient.
(function () {
  var panel = document.querySelector(".wiki-commandes .panel-body");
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
