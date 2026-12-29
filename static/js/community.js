// Page d'un personnage : l'adresse donne son serveur et son nom, l'API publique du serveur de jeu donne le reste.
(function () {
  var root = document.querySelector("[data-sheet]");
  if (!root || !window.fetch) return;
  var el = Alaxar.el;
  var number = Alaxar.number;
  var address = Alaxar.sheetAddress();

  // Emplacements d'équipement, avec les numéros du client.
  var SLOTS = ["Amulette", "Arme", "Anneau", "Ceinture", "Anneau", "Bottes", "Coiffe", "Cape", "Familier",
    "Dofus", "Dofus", "Dofus", "Dofus", "Dofus", "Dofus", "Bouclier"];

  function say(text, isError) {
    Alaxar.clear(root);
    root.appendChild(el("p", isError ? { className: "account-message account-error", text: text } : { text: text }));
    root.appendChild(el("p", {}, [el("a", { href: "/ladder/", text: "Retour au ladder" })]));
  }

  function facts(entries) {
    return el("ul", { className: "account-facts" }, entries.filter(Boolean).map(function (entry) {
      return el("li", {}, [el("span", { text: entry[0] }), " ", el("strong", {}, [entry[1]])]);
    }));
  }

  function section(title, content) {
    return content ? el("section", {}, [el("h2", { text: title }), content]) : null;
  }

  function colors(values) {
    var chosen = values.filter(function (color) { return color >= 0; });
    if (!chosen.length) return null;
    return ["Couleurs", el("span", { className: "swatches" }, chosen.map(function (color) {
      var swatch = el("span", { className: "swatch" });
      swatch.style.backgroundColor = "#" + ("00000" + color.toString(16)).slice(-6);
      return swatch;
    }))];
  }

  function equipment(items) {
    if (!items.length) return el("p", { text: "Ce personnage ne porte rien." });
    return el("ul", { className: "tiles" }, items.map(function (item) {
      return el("li", {}, [el("a", { href: "/encyclopedia/items/" + item.id + "/" }, [
        Alaxar.picture(item.image, "game-portrait"),
        el("span", {}, [el("small", { text: SLOTS[item.position] || "" }), el("strong", { text: item.name }),
          el("small", { text: "Niveau " + item.level })])])]);
    }));
  }

  function jobs(practised) {
    if (!practised.length) return null;
    return el("ul", { className: "tiles tiles-small" }, practised.map(function (job) {
      return el("li", {}, [Alaxar.picture("jobs/" + job.id),
        el("span", {}, [el("strong", { text: job.name }), el("small", { text: "Niveau " + job.level })])]);
    }));
  }

  function achievements(profile) {
    return el("div", {}, [
      el("p", { text: number(profile.points) + " points, " + profile.achievements + " succès sur "
        + profile.achievementCount + "." }),
      profile.lastAchievements.length ? el("div", { className: "table-scroll" }, [
        Alaxar.table("encyclopedia-list", ["Derniers succès", "Points", "Obtenu le"],
          profile.lastAchievements.map(function (earned) {
            return [el("strong", { text: earned.name }), String(earned.points),
              earned.day.split("-").reverse().join("/")];
          }))]) : null]);
  }

  function character(profile, server) {
    var who = profile.character;
    var breed = Alaxar.BREEDS[who.breed] || "";
    return [
      el("div", { className: "sheet-head" }, [
        Alaxar.picture("artworks/" + who.breed + who.gender, "sheet-artwork"),
        el("div", {}, [el("h1", { text: who.name }), facts([
          ["Serveur", server.name],
          ["Classe", breed],
          ["Niveau", String(who.level)],
          ["Expérience", number(profile.experience)],
          who.guild ? ["Guilde", who.guild.name] : null,
          colors(profile.colors),
        ])])]),
      section("Équipement", equipment(profile.equipment)),
      section("Métiers", jobs(profile.jobs)),
      section("Succès", achievements(profile)),
    ];
  }

  var KINDS = {
    character: {
      path: function (key) { return "/characters/" + encodeURIComponent(key); },
      render: character,
      name: function (profile) { return profile.character.name; },
      missing: "Aucun profil public à ce nom : le personnage n'existe pas, ou son joueur a masqué sa page.",
    },
  };
  var kind = KINDS[root.getAttribute("data-sheet")];

  if (!address) {
    say("Choisis un personnage dans le ladder pour ouvrir son profil.");
    return;
  }
  Alaxar.currentServer().then(function (server) {
    // Un serveur inconnu n'est pas remplacé par un autre : ce ne serait pas la bonne page.
    if (!server || server.id !== address.server) return say(kind.missing);
    return Alaxar.read(kind.path(address.key)).then(function (found) {
      if (found.notFound) return say(kind.missing);
      Alaxar.clear(root);
      kind.render(found, server).forEach(function (node) { if (node) root.appendChild(node); });
      document.title = kind.name(found) + document.title.slice(document.title.lastIndexOf(" - "));
    });
  }).catch(function () {
    say("Le serveur de jeu ne répond pas : cette page revient dès qu'il redémarre.", true);
  });
})();
