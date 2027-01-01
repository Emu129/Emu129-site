// Les services de la boutique sur un personnage : nom, sexe, couleurs, les trois d'un coup, ou classe. Chaque serveur de jeu vend les
// siens, pour ses personnages.
(function () {
  var shop = document.querySelector("[data-shop]");
  if (!shop) return;
  var el = Alaxar.el;
  var ogrines = window.AlaxarOgrines;
  var SERVICES = {
    name: { title: "Changement de nom", renames: true },
    gender: { title: "Changement de sexe", switchesGender: true },
    colors: { title: "Changement de couleurs", recolors: true },
    "new-life": { title: "Pack Nouvelle vie", renames: true, switchesGender: true, recolors: true },
    breed: { title: "Changement de classe", changesBreed: true },
  };
  var panel = shop.querySelector("[data-service-form]");
  var counters = [];

  /** Ce que vend chaque serveur, et les personnages du compte ; un serveur arrêté ou plus ancien n'en donne pas. */
  function load() {
    return Alaxar.servers().then(function (servers) {
      return Promise.all(servers.map(function (server) {
        var path = "/servers/" + server.id + "/account/characters";
        return ogrines.api("GET", path + "/services").then(function (counter) {
          return counter.error ? null : { server: server, path: path, prices: counter.prices, characters: counter.characters };
        });
      }));
    }).then(function (found) { counters = found.filter(Boolean); });
  }

  function choices(service) {
    var all = [];
    counters.forEach(function (counter) {
      if (!counter.prices[service]) return;
      counter.characters.forEach(function (character) {
        all.push({ character: character, server: counter.server, path: counter.path, price: counter.prices[service],
          label: character.name + (counters.length > 1 ? " (" + counter.server.name + ")" : "") });
      });
    });
    return all;
  }

  function showCards() {
    Object.keys(SERVICES).forEach(function (service) {
      var card = shop.querySelector('[data-offer="service/' + service + '"]');
      var seller = counters.filter(function (counter) { return counter.prices[service]; })[0];
      if (!card || !seller) return;
      var choose = el("button", { type: "button", className: "button button-small", text: "Choisir" });
      choose.addEventListener("click", function () { openForm(service); });
      card.replaceChild(el("div", { className: "shop-till" }, [ogrines.amount(seller.prices[service]), choose]),
        card.querySelector(".shop-unavailable, .shop-till"));
    });
  }

  function closeForm() {
    panel.hidden = true;
    // Retire aussi l'aperçu, qui tournerait encore caché
    Alaxar.clear(panel);
  }

  function openForm(service) {
    var offer = SERVICES[service];
    var all = choices(service);
    panel.hidden = false;
    if (!all.length) {
      ogrines.fill(panel, [el("h3", { text: offer.title }), el("p", { text: "Tu n'as pas encore de personnage." })]);
      return;
    }
    var select = el("select", { name: "character" }, all.map(function (choice, index) {
      return el("option", { value: String(index), text: choice.label });
    }));
    var name = offer.renames && el("input", { name: "newName", required: "", minlength: "2", maxlength: "20",
      pattern: "[A-Za-z\\-]{2,20}", title: "2 à 20 lettres sans accent, et un tiret au plus", autocomplete: "off" });
    var gender = offer.switchesGender && el("p", { className: "small" });
    var preview = offer.recolors && AlaxarPreview.create();
    // L'aperçu reste en place quand on change de personnage : retiré de la page, il repartirait de zéro
    var colorChoice = offer.recolors && el("div", {});
    var colorBox = offer.recolors && el("div", { className: "service-colors" }, [preview.node, colorChoice]);
    var colors = null;
    var breed = offer.changesBreed && el("select", { name: "breed" });
    var pay = el("button", { type: "submit", className: "button" });
    var cancel = el("button", { type: "button", className: "button button-secondary", text: "Annuler" });
    var answer = el("p", { className: "account-message", role: "status", hidden: true });
    var form = el("form", { className: "account-form service-form" + (offer.recolors ? " service-form-colors" : "") }, [
      el("label", {}, ["Personnage ", select]),
      name && el("label", {}, ["Nouveau nom ", name]), gender, colorBox,
      breed && el("label", {}, ["Nouvelle classe ", breed]),
      breed && el("p", { className: "small", text: "Il garde son niveau, ses objets, ses métiers, ses quêtes et ses parchemins. Il "
        + "retrouve tous ses points à répartir et son équipement retourne dans son sac." }),
      el("p", { className: "small", text: "Le personnage doit être hors du jeu. Un changement ne s'annule pas." }), answer,
      el("div", { className: "service-buttons" }, [pay, cancel])]);

    function selected() { return all[Number(select.value)]; }
    function follow() {
      var choice = selected();
      ogrines.fill(pay, ["Payer ", ogrines.amount(choice.price)]);
      if (gender) gender.textContent = choice.character.gender ? "Elle deviendra un homme." : "Il deviendra une femme.";
      if (breed) {
        ogrines.fill(breed, Alaxar.BREEDS.map(function (label, id) {
          return id && id !== choice.character.breed ? el("option", { value: String(id), text: label }) : null;
        }).filter(Boolean));
      }
      if (colorBox) {
        var shownGender = offer.switchesGender ? 1 - choice.character.gender : choice.character.gender;
        colors = AlaxarColors.create(choice.character.colors,
          AlaxarPreview.breedColors(choice.character.breed, shownGender), preview.paint);
        ogrines.fill(colorChoice, [colors.node]);
        dress(choice, shownGender);
      }
    }
    /** L'aperçu porte l'équipement du profil public ; un profil masqué n'en donne pas. */
    function dress(choice, gender) {
      ogrines.api("GET", "/servers/" + choice.server.id + "/characters/" + encodeURIComponent(choice.character.name))
        .then(function (profile) {
          if (selected() !== choice) return;
          preview.show({ breed: choice.character.breed, gender: gender, equipment: profile.equipment }, colors.values());
        });
    }
    function refuse(text) {
      answer.textContent = text;
      answer.className = "account-message account-error";
      answer.hidden = false;
    }
    select.addEventListener("change", follow);
    cancel.addEventListener("click", closeForm);
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var choice = selected();
      pay.disabled = true;
      answer.hidden = true;
      ogrines.api("POST", choice.path + "/" + encodeURIComponent(choice.character.name) + "/services/" + service, Object.assign({
        newName: name ? name.value : null, colors: offer.recolors ? colors.values() : null,
      }, breed ? { breed: Number(breed.value) } : {})).then(function (receipt) {
        pay.disabled = false;
        if (receipt.error) {
          refuse(ogrines.errorText(receipt));
          return;
        }
        closeForm();
        ogrines.shopMessage("C'est fait ! " + receipt.name + " est prêt pour sa prochaine connexion.");
        return load().then(showCards);
      });
    });
    follow();
    ogrines.fill(panel, [el("h3", { text: offer.title }), form]);
    panel.scrollIntoView({ block: "nearest" });
  }

  window.AlaxarSession.ready.then(function (me) {
    if (me) return load().then(showCards);
  });
})();
