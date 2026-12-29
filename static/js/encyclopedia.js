// Encyclopédie : listes et fiches des monstres, objets et panoplies, lues sur l'API publique du serveur
// (/api/encyclopedia/). Les données reçues ne passent jamais par innerHTML : tout est construit avec textContent.
(function () {
  var root = document.querySelector("[data-encyclopedia][data-section]");
  if (!root || !window.fetch) return;
  var section = root.getAttribute("data-section");
  var match = location.pathname.match(/^\/encyclopedia\/[a-z]+\/(\d+)\/?$/);
  var sheetId = match ? Number(match[1]) : null;

  var ELEMENTS = [["neutral", "Neutre"], ["earth", "Terre"], ["fire", "Feu"], ["water", "Eau"], ["air", "Air"]];
  var el = Alaxar.el;
  var number = Alaxar.number;
  var SINGULAR = { monsters: "monstre", items: "objet", sets: "panoplie" };

  function link(kind, id, name) {
    return el("a", { href: "/encyclopedia/" + kind + "/" + id + "/", text: name });
  }

  function pictured(image, node) {
    return el("span", { className: "pictured" }, [Alaxar.picture(image), node]);
  }

  /** La fiche, avec son dessin à côté. */
  function introduction(image, children) {
    return el("div", { className: "encyclopedia-card encyclopedia-introduction" }, [
      Alaxar.picture(image, "game-portrait"), el("div", {}, children)]);
  }

  function api(path) {
    return Alaxar.gameApi("/encyclopedia" + path).then(function (address) {
      return fetch(address, { headers: { Accept: "application/json" } });
    }).then(function (response) {
      if (response.status === 404) return { notFound: true };
      if (!response.ok) throw new Error(String(response.status));
      return response.json();
    });
  }

  function clear() {
    while (root.firstChild) root.removeChild(root.firstChild);
  }

  function failure() {
    clear();
    root.appendChild(el("p", { className: "account-message account-error",
      text: "Le serveur de jeu ne répond pas : l'encyclopédie revient dès qu'il redémarre." }));
  }

  function block(title, children) {
    return [el("h2", { text: title })].concat(children);
  }

  // ---------- Listes ----------

  var params = new URLSearchParams(location.search);
  var state = {
    q: params.get("q") || "",
    family: params.get("family") || "",
    type: params.get("type") || "",
    minLevel: params.get("minLevel") || "",
    maxLevel: params.get("maxLevel") || "",
    page: Number(params.get("page")) || 1,
  };

  function query() {
    var search = new URLSearchParams();
    Object.keys(state).forEach(function (key) {
      if (state[key] && !(key === "page" && state.page === 1)) search.set(key, state[key]);
    });
    return search.toString();
  }

  var results;
  var counter;
  var pager;
  var listRequest = 0;

  function listForm(filters) {
    var form = el("form", { className: "encyclopedia-search", role: "search" });
    var field = el("input", { type: "search", name: "q", value: state.q, maxlength: "100",
      placeholder: section === "monsters" ? "Chercher un monstre (ex. Bouftou)…"
        : section === "items" ? "Chercher un objet (ex. Coiffe)…" : "Chercher une panoplie…",
      "aria-label": "Chercher" });
    form.appendChild(field);

    if (section === "monsters") {
      var family = el("select", { name: "family", "aria-label": "Famille" }, [el("option", { value: "", text: "Toutes les familles" })]);
      filters.monsterFamilies.forEach(function (name) {
        family.appendChild(el("option", { value: name, text: name, selected: name === state.family }));
      });
      form.appendChild(family);
    }
    if (section === "items") {
      var type = el("select", { name: "type", "aria-label": "Type d'objet" }, [el("option", { value: "", text: "Tous les types" })]);
      var groups = {};
      filters.itemTypes.forEach(function (itemType) {
        if (!groups[itemType.category]) {
          groups[itemType.category] = el("optgroup", { label: itemType.category });
          type.appendChild(groups[itemType.category]);
        }
        groups[itemType.category].appendChild(el("option", { value: String(itemType.id),
          text: itemType.name + " (" + itemType.count + ")", selected: String(itemType.id) === state.type }));
      });
      form.appendChild(type);
      form.appendChild(el("label", { className: "encyclopedia-level" }, ["Niveau ",
        el("input", { type: "number", name: "minLevel", min: "0", max: "200", value: state.minLevel, placeholder: "1", "aria-label": "Niveau minimum" }),
        " à ",
        el("input", { type: "number", name: "maxLevel", min: "0", max: "200", value: state.maxLevel, placeholder: "200", "aria-label": "Niveau maximum" })]));
    }
    form.appendChild(el("button", { className: "button", type: "submit", text: "Chercher" }));

    var timer;
    function update(immediate) {
      clearTimeout(timer);
      timer = setTimeout(function () {
        ["q", "family", "type", "minLevel", "maxLevel"].forEach(function (key) {
          if (form.elements[key]) state[key] = form.elements[key].value.trim();
        });
        state.page = 1;
        loadList();
      }, immediate ? 0 : 300);
    }
    form.addEventListener("submit", function (event) { event.preventDefault(); update(true); });
    form.addEventListener("input", function (event) { if (event.target.tagName === "INPUT") update(false); });
    form.addEventListener("change", function (event) { if (event.target.tagName === "SELECT") update(true); });
    return form;
  }

  function header(columns) {
    return el("thead", {}, [el("tr", {}, columns.map(function (column) { return el("th", { text: column }); }))]);
  }

  function row(cells) {
    return el("tr", {}, cells.map(function (cell) {
      return el("td", {}, [cell]);
    }));
  }

  function levels(min, max) {
    return min === max ? String(min) : min + " à " + max;
  }

  function renderList(page) {
    while (results.firstChild) results.removeChild(results.firstChild);
    counter.textContent = page.total === 0 ? "Aucun résultat."
      : page.total + " " + SINGULAR[section] + (page.total > 1 ? "s" : "")
        + (page.pageCount > 1 ? " · page " + page.page + " sur " + page.pageCount : "");
    if (!page.results.length) return;
    var table;
    if (section === "monsters") {
      table = el("table", { className: "encyclopedia-list" }, [header(["Monstre", "Famille", "Niveau"]),
        el("tbody", {}, page.results.map(function (monster) {
          return row([pictured(monster.image, link("monsters", monster.id, monster.name)), monster.family, levels(monster.minLevel, monster.maxLevel)]);
        }))]);
    } else if (section === "items") {
      table = el("table", { className: "encyclopedia-list" }, [header(["Objet", "Type", "Niveau"]),
        el("tbody", {}, page.results.map(function (item) {
          return row([pictured(item.image, link("items", item.id, item.name)), item.type, String(item.level)]);
        }))]);
    } else {
      table = el("table", { className: "encyclopedia-list" }, [header(["Panoplie", "Objets", "Niveau"]),
        el("tbody", {}, page.results.map(function (set) {
          return row([el("span", {}, [link("sets", set.id, set.name),
            set.images ? el("span", { className: "set-pictures" }, set.images.map(function (image) { return Alaxar.picture(image); })) : null]),
            String(set.itemCount), String(set.level)]);
        }))]);
    }
    results.appendChild(table);
    renderPager(page);
  }

  function renderPager(page) {
    while (pager.firstChild) pager.removeChild(pager.firstChild);
    if (page.pageCount <= 1) return;
    function go(target, label, current) {
      var button = el("button", { type: "button", className: "button button-small" + (current ? " current" : ""),
        text: label, disabled: current, "aria-current": current ? "page" : null });
      button.addEventListener("click", function () {
        state.page = target;
        loadList();
        root.scrollIntoView({ behavior: "smooth", block: "start" });
      });
      return button;
    }
    if (page.page > 1) pager.appendChild(go(page.page - 1, "« Précédente"));
    var first = Math.max(1, page.page - 3);
    var last = Math.min(page.pageCount, page.page + 3);
    if (first > 1) { pager.appendChild(go(1, "1")); if (first > 2) pager.appendChild(el("span", { text: "…" })); }
    for (var pageNumber = first; pageNumber <= last; pageNumber++) pager.appendChild(go(pageNumber, String(pageNumber), pageNumber === page.page));
    if (last < page.pageCount) {
      if (last < page.pageCount - 1) pager.appendChild(el("span", { text: "…" }));
      pager.appendChild(go(page.pageCount, String(page.pageCount)));
    }
    if (page.page < page.pageCount) pager.appendChild(go(page.page + 1, "Suivante »"));
  }

  function loadList() {
    var search = query();
    var server = new URLSearchParams(location.search).get("server");
    var shown = [server ? "server=" + encodeURIComponent(server) : "", search].filter(Boolean).join("&");
    history.replaceState(null, "", location.pathname + (shown ? "?" + shown : ""));
    var request = ++listRequest;
    api("/" + section + (search ? "?" + search : "")).then(function (page) {
      if (request === listRequest) renderList(page);
    }, failure);
  }

  function showList() {
    api("/filters").then(function (filters) {
      clear();
      root.appendChild(listForm(filters));
      counter = el("p", { className: "encyclopedia-count small" });
      results = el("div", { className: "encyclopedia-results" });
      pager = el("nav", { className: "encyclopedia-pager", "aria-label": "Pages" });
      root.appendChild(counter);
      root.appendChild(results);
      root.appendChild(pager);
      loadList();
    }, failure);
  }

  // ---------- Fiches ----------

  function title(text) {
    document.title = text + " - " + document.title.split(" - ").slice(-1)[0];
    var heading = document.querySelector(".encyclopedia .panel-title h1");
    if (heading) heading.textContent = text;
  }

  function facts(entries) {
    return el("ul", { className: "encyclopedia-facts" }, entries.filter(function (entry) { return entry; })
      .map(function (entry) { return el("li", {}, [el("span", { text: entry[0] }), " ", el("strong", {}, [entry[1]])]); }));
  }

  function list(className, entries) {
    return el("ul", { className: className }, entries.map(function (entry) { return el("li", {}, [entry]); }));
  }

  function dropRate(drop) {
    var text = String(drop.percent).replace(".", ",") + " %";
    if (drop.threshold > 0) text += " · dès " + drop.threshold + " de prospection";
    if (drop.maxPerFight > 0) text += " · " + drop.maxPerFight + " par combat au plus";
    return text;
  }

  function monsterSheet(monster) {
    title(monster.name);
    var nodes = [introduction(monster.image, [facts([
      ["Famille", monster.family],
      ["Niveau", levels(monster.grades.length ? monster.grades[0].level : 0,
        monster.grades.length ? monster.grades[monster.grades.length - 1].level : 0)],
      monster.maxKamas > 0 ? ["Kamas", levels(number(monster.minKamas), number(monster.maxKamas))] : null,
    ])])];
    if (monster.grades.length) {
      var gradeRow = function (label, value, className) {
        return el("tr", { className: className }, [el("th", { text: label })].concat(monster.grades.map(function (grade) {
          return el("td", {}, [value(grade)]);
        })));
      };
      var rows = [
        gradeRow("Niveau", function (grade) { return String(grade.level); }),
        gradeRow("Points de vie", function (grade) { return number(grade.life); }),
        gradeRow("PA", function (grade) { return String(grade.actionPoints); }),
        gradeRow("PM", function (grade) { return String(grade.movementPoints); }),
        gradeRow("Initiative", function (grade) { return number(grade.initiative); }),
        gradeRow("Expérience", function (grade) { return number(grade.experience); }),
      ];
      ELEMENTS.forEach(function (element, index) {
        rows.push(gradeRow("Résistance " + element[1].toLowerCase(), function (grade) {
          return grade.resistances[index] + " %";
        }, "element element-" + element[0]));
      });
      rows.push(gradeRow("Esquive PA", function (grade) { return String(grade.dodgeActionPoints); }));
      rows.push(gradeRow("Esquive PM", function (grade) { return String(grade.dodgeMovementPoints); }));
      nodes = nodes.concat(block("Caractéristiques par grade", [el("div", { className: "table-scroll" }, [
        el("table", { className: "encyclopedia-grades" }, [
          el("thead", {}, [el("tr", {}, [el("th", { text: "Grade" })].concat(monster.grades.map(function (grade) {
            return el("th", { text: String(grade.grade) });
          })))]),
          el("tbody", {}, rows)])])]));
    }
    nodes = nodes.concat(block("Butin", monster.drops.length ? [el("table", { className: "encyclopedia-list" }, [
      header(["Objet", "Chance"]),
      el("tbody", {}, monster.drops.map(function (drop) { return row([pictured(drop.itemImage, link("items", drop.itemId, drop.itemName)), dropRate(drop)]); }))])]
      : [el("p", { className: "small", text: "Ce monstre ne laisse rien de particulier." })]));
    nodes = nodes.concat(block("Où le trouver", monster.areas.length ? [list("encyclopedia-areas", monster.areas)]
      : [el("p", { className: "small", text: "Il n'apparaît dans aucune zone connue (invocation, quête ou événement)." })]));
    return nodes;
  }

  function itemSheet(item) {
    title(item.name);
    var nodes = [introduction(item.image, [
      facts([["Type", item.type], ["Niveau", String(item.level)], ["Poids", item.weight + " pod" + (item.weight > 1 ? "s" : "")],
        item.price > 0 ? ["Prix de base", number(item.price) + " kamas"] : null,
        item.set ? ["Panoplie", link("sets", item.set.id, item.set.name)] : null]),
      item.description ? el("p", { className: "encyclopedia-description", text: item.description }) : null])];
    nodes = nodes.concat(block("Effets", item.effects.length ? [list("encyclopedia-effects", item.effects)]
      : [el("p", { className: "small", text: "Aucun effet." })]));
    if (item.conditions.length) nodes = nodes.concat(block("Conditions", [list("encyclopedia-conditions", item.conditions)]));
    if (item.recipe) {
      nodes = nodes.concat(block("Recette" + (item.recipe.job ? " (" + item.recipe.job + ")" : ""), [
        list("encyclopedia-recipe", item.recipe.ingredients.map(function (ingredient) {
          return pictured(ingredient.image, el("span", {}, [ingredient.quantity + " × ", link("items", ingredient.id, ingredient.name)]));
        }))]));
    }
    if (item.usedIn.length) {
      nodes = nodes.concat(block("Sert à fabriquer", [list("encyclopedia-used-in", item.usedIn.map(function (used) {
        return pictured(used.image, link("items", used.id, used.name));
      }))]));
    }
    if (item.droppedBy.length) {
      nodes = nodes.concat(block("Laissé par", [el("table", { className: "encyclopedia-list" }, [
        header(["Monstre", "Chance"]),
        el("tbody", {}, item.droppedBy.map(function (drop) { return row([pictured(drop.monsterImage, link("monsters", drop.monsterId, drop.monsterName)), dropRate(drop)]); }))])]));
    }
    return nodes;
  }

  function setSheet(set) {
    title(set.name);
    var nodes = [facts([["Objets", String(set.items.length)], ["Niveau", String(set.level)]])];
    nodes = nodes.concat(block("Objets de la panoplie", [el("table", { className: "encyclopedia-list" }, [
      header(["Objet", "Type", "Niveau"]),
      el("tbody", {}, set.items.map(function (item) { return row([pictured(item.image, link("items", item.id, item.name)), item.type, String(item.level)]); }))])]));
    nodes = nodes.concat(block("Bonus", set.bonuses.length ? [el("div", { className: "encyclopedia-bonuses" },
      set.bonuses.map(function (bonus) {
        return el("div", { className: "encyclopedia-bonus" }, [el("h3", { text: bonus.itemCount + " objets" }),
          list("encyclopedia-effects", bonus.effects)]);
      }))] : [el("p", { className: "small", text: "Cette panoplie ne donne pas de bonus." })]));
    return nodes;
  }

  function showSheet() {
    api("/" + section + "/" + sheetId).then(function (sheet) {
      clear();
      if (sheet.notFound) {
        root.appendChild(el("p", { text: "Cette fiche n'existe pas. " }, [el("a", { href: "/encyclopedia/" + section + "/", text: "Retour à la liste" })]));
        return;
      }
      var nodes = section === "monsters" ? monsterSheet(sheet) : section === "items" ? itemSheet(sheet) : setSheet(sheet);
      nodes.forEach(function (node) { root.appendChild(node); });
      root.appendChild(el("p", { className: "back" }, [el("a", { href: "/encyclopedia/" + section + "/",
        text: "Retour à la liste" })]));
    }, failure);
  }

  // Le butin change d'un serveur à l'autre : le choix est au-dessus de chaque page.
  var show = sheetId === null ? showList : showSheet;
  Alaxar.serverPicker(root.parentNode, show).then(show);
})();
