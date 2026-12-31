// Les services de la boutique qui ont chacun leur adresse sur le serveur de jeu. Un serveur arrêté, plus ancien ou qui ne vend
// pas un service n'y répond pas : si aucun ne le vend, la carte reste « Non dispo ».
(function () {
  var shop = document.querySelector("[data-shop]");
  if (!shop) return;
  var el = Alaxar.el;
  var ogrines = window.AlaxarOgrines;
  var panel = shop.querySelector("[data-service-form]");

  /**
   * path    : adresse du service sur un serveur
   * choices : ce qu'on peut choisir d'après la réponse d'un serveur, [{ label, ... }]
   * choose  : le nom de ce choix dans le formulaire
   * empty   : la phrase quand il n'y a rien à choisir
   * about   : la phrase sous le choix
   * fields  : ce que le joueur remplit en plus, s'il y a lieu
   * order   : [adresse, contenu] de l'achat
   * done    : la phrase après l'achat
   */
  var OFFERS = {
    slot: {
      title: "Emplacement de personnage", path: "/account/characters/slots", choose: "Serveur",
      choices: function (offer, server) { return [{ label: server.name, server: server.name, offer: offer }]; },
      about: function (choice) {
        var offer = choice.offer;
        return "Tu peux avoir " + offer.slots + " personnages sur " + choice.server + ". Emplacements achetés : " + offer.bought
          + " sur " + offer.most + ".";
      },
      order: function () { return ["", null]; },
      done: function (choice) { return "C'est fait ! Tu as un emplacement de plus sur " + choice.server + "."; },
    },
    guild: {
      title: "Changement de nom de guilde", path: "/account/characters/guilds", choose: "Guilde",
      empty: "Aucun de tes personnages ne mène une guilde.",
      choices: function (offer, server) {
        return offer.guilds.map(function (led) {
          return { label: led.guild + " (" + led.leader + ", " + server.name + ")", guild: led.guild, leader: led.leader };
        });
      },
      about: function () {
        return "3 à 30 lettres sans accent, avec des espaces ou des tirets, une majuscule au début. Les membres en jeu voient le "
          + "nouveau nom aussitôt.";
      },
      fields: function () { return [textField("Nouveau nom", "newName", 30)]; },
      order: function (choice, form) {
        return ["", { leader: choice.leader, newName: form.elements.newName.value.trim() }];
      },
      done: function (choice, body) { return "C'est fait ! La guilde " + choice.guild + " s'appelle " + body.newName + "."; },
    },
    restore: {
      title: "Restauration de personnage", path: "/account/characters/deleted", choose: "Personnage",
      empty: "Tu n'as pas supprimé de personnage récemment.",
      choices: function (offer, server) {
        return offer.characters.map(function (deleted) {
          return { deleted: deleted, label: deleted.name + ", " + Alaxar.BREEDS[deleted.breed] + " niveau " + deleted.level + " ("
            + server.name + ")" };
        });
      },
      about: function (choice) {
        var until = new Date(choice.deleted.until).toLocaleDateString("fr-FR");
        return (choice.deleted.nameTaken ? "Un autre personnage a pris son nom : choisis-en un nouveau. " : "")
          + "Il revient avec son niveau, ses objets et ses métiers, sans sa guilde ni son mariage. Tu peux le reprendre jusqu'au "
          + until + ".";
      },
      fields: function () { return [textField("Nouveau nom (vide pour garder le sien)", "newName", 20, true)]; },
      order: function (choice, form) { return ["", { id: choice.deleted.id, newName: form.elements.newName.value.trim() }]; },
      done: function (choice, body) { return "C'est fait ! " + (body.newName || choice.deleted.name) + " est de retour."; },
    },
  };

  function textField(label, name, maxLength, optional) {
    return el("label", {}, [label + " ", el("input", { name: name, required: !optional, maxLength: maxLength,
      autocomplete: "off" })]);
  }

  /** @returns ce que vend chaque serveur : [{ path, price, choices }] */
  function load(offer) {
    return Alaxar.servers().then(function (servers) {
      return Promise.all(servers.map(function (server) {
        var path = "/servers/" + server.id + offer.path;
        return ogrines.api("GET", path).then(function (answer) {
          if (answer.error) return null;
          var choices = offer.choices(answer, server).map(function (choice) {
            return Object.assign({ path: path, price: answer.price }, choice);
          });
          return { price: answer.price, choices: choices };
        });
      }));
    }).then(function (found) { return found.filter(Boolean); });
  }

  function showCard(key) {
    var offer = OFFERS[key];
    var card = shop.querySelector('[data-offer="service/' + key + '"]');
    if (!card) return Promise.resolve();
    return load(offer).then(function (sellers) {
      if (!sellers.length) return;
      var choose = el("button", { type: "button", className: "button button-small", text: "Choisir" });
      choose.addEventListener("click", function () {
        openForm(key, [].concat.apply([], sellers.map(function (seller) { return seller.choices; })));
      });
      card.replaceChild(el("div", { className: "shop-till" }, [ogrines.amount(sellers[0].price), choose]),
        card.querySelector(".shop-unavailable, .shop-till"));
    });
  }

  function openForm(key, choices) {
    var offer = OFFERS[key];
    panel.hidden = false;
    if (!choices.length) {
      ogrines.fill(panel, [el("h3", { text: offer.title }), el("p", { text: offer.empty })]);
      return;
    }
    var select = el("select", { name: "choice" }, choices.map(function (choice, index) {
      return el("option", { value: String(index), text: choice.label });
    }));
    var about = el("p", { className: "small" });
    var pay = el("button", { type: "submit", className: "button" });
    var cancel = el("button", { type: "button", className: "button button-secondary", text: "Annuler" });
    var answer = el("p", { className: "account-message account-error", role: "status", hidden: true });
    var form = el("form", { className: "account-form service-form" }, [el("label", {}, [offer.choose + " ", select])].concat(
      offer.fields ? offer.fields() : [], [about, answer, el("div", { className: "service-buttons" }, [pay, cancel])]));

    function selected() { return choices[Number(select.value)]; }
    function follow() {
      ogrines.fill(pay, ["Payer ", ogrines.amount(selected().price)]);
      about.textContent = offer.about(selected());
    }
    select.addEventListener("change", follow);
    cancel.addEventListener("click", function () { panel.hidden = true; });
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var choice = selected();
      var order = offer.order(choice, form);
      pay.disabled = true;
      answer.hidden = true;
      ogrines.api("POST", choice.path + order[0], order[1]).then(function (receipt) {
        pay.disabled = false;
        if (receipt.error) {
          answer.textContent = ogrines.errorText(receipt);
          answer.hidden = false;
          return;
        }
        panel.hidden = true;
        ogrines.shopMessage(offer.done(choice, order[1]));
        return showCard(key);
      });
    });
    follow();
    ogrines.fill(panel, [el("h3", { text: offer.title }), form]);
    panel.scrollIntoView({ block: "nearest" });
  }

  window.AlaxarSession.ready.then(function (me) {
    if (me) return Promise.all(Object.keys(OFFERS).map(showCard));
  });
})();
